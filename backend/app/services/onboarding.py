"""
Onboarding Service
Bulk student upload and activation
"""
import uuid
from datetime import datetime
from typing import List, Optional, Tuple
from io import BytesIO
import pandas as pd
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.models.user import User, UserRole
from app.models.student import Student
from app.models.upload_history import UploadHistory, UploadStatus
from app.core.security import create_activation_token
from app.services.email import email_service


class OnboardingService:
    """Service for bulk student onboarding."""
    
    REQUIRED_COLUMNS = ["registration_number", "name", "course", "branch", "email"]
    OPTIONAL_COLUMNS = ["batch", "phone", "cgpa", "year"]
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def parse_upload_file(
        self,
        file_content: bytes,
        filename: str
    ) -> Tuple[List[dict], List[dict], int]:
        """
        Parse uploaded CSV/Excel file.
        
        Args:
            file_content: File bytes
            filename: Original filename
        
        Returns:
            Tuple of (valid_records, errors, total_count)
        """
        try:
            # Determine file type and read
            if filename.endswith(".csv"):
                df = pd.read_csv(BytesIO(file_content))
            elif filename.endswith((".xlsx", ".xls")):
                df = pd.read_excel(BytesIO(file_content))
            else:
                return [], [{"row": 0, "error": "Unsupported file format"}], 0
            
            # Normalize column names
            df.columns = df.columns.str.lower().str.strip().str.replace(" ", "_")
            
            # Check required columns
            missing_cols = [col for col in self.REQUIRED_COLUMNS if col not in df.columns]
            if missing_cols:
                return [], [{"row": 0, "error": f"Missing columns: {missing_cols}"}], 0
            
            valid_records = []
            errors = []
            
            for idx, row in df.iterrows():
                row_num = idx + 2  # Account for header row and 0-indexing
                record = {}
                row_errors = []
                
                # Validate required fields
                for col in self.REQUIRED_COLUMNS:
                    value = row.get(col)
                    if pd.isna(value) or str(value).strip() == "":
                        row_errors.append(f"Missing {col}")
                    else:
                        cleaning_val = str(value).strip()
                        # Force uppercase for specific text fields
                        if col in ["registration_number", "name", "course", "branch"]:
                            cleaning_val = cleaning_val.upper()
                            # Normalize Branch: Replace / with & (e.g. AI/ML -> AI&ML)
                            if col == "branch":
                                cleaning_val = cleaning_val.replace("/", "&")
                        elif col == "email":
                            cleaning_val = cleaning_val.lower()  # Keep email lowercase
                            
                        record[col] = cleaning_val
                
                # Validate email format
                if "email" in record:
                    email = record["email"]
                    if "@" not in email or "." not in email.split("@")[-1]:
                        row_errors.append(f"Invalid email: {email}")
                
                # Validate year (optional now, default to 0)
                if "year" in df.columns and not pd.isna(row.get("year")):
                    try:
                        record["year"] = int(float(row["year"]))
                        if record["year"] < 1 or record["year"] > 5:
                           # Relaxing validation since we are defaulting to 0 anyway if missing
                           pass 
                    except ValueError:
                        record["year"] = 0 # Default on error
                else:
                    record["year"] = 0 # Default if missing
                
                # Add optional fields
                for col in self.OPTIONAL_COLUMNS:
                    if col in df.columns and not pd.isna(row.get(col)):
                        val = str(row[col]).strip()
                        if col == "batch":
                            val = val.upper()
                        record[col] = val
                
                if row_errors:
                    errors.append({
                        "row": row_num,
                        "registration_number": record.get("registration_number", ""),
                        "errors": row_errors
                    })
                else:
                    valid_records.append(record)
            
            return valid_records, errors, len(df)
            
        except Exception as e:
            return [], [{"row": 0, "error": f"File parsing error: {str(e)}"}], 0
    
    async def check_duplicates(
        self,
        records: List[dict]
    ) -> Tuple[List[dict], List[dict]]:
        """
        Check for duplicate registration numbers and emails.
        
        Returns:
            Tuple of (new_records, duplicate_errors)
        """
        if not records:
            return [], []
        
        # Get existing registration numbers
        reg_numbers = [r["registration_number"] for r in records]
        existing_students = await self.db.execute(
            select(Student.registration_number).where(
                Student.registration_number.in_(reg_numbers)
            )
        )
        existing_regs = {row[0] for row in existing_students.fetchall()}
        
        # Get existing emails
        emails = [r["email"] for r in records]
        existing_users = await self.db.execute(
            select(User.email).where(User.email.in_(emails))
        )
        existing_emails = {row[0].lower() for row in existing_users.fetchall()}
        
        new_records = []
        duplicates = []
        
        for record in records:
            if record["registration_number"] in existing_regs:
                duplicates.append({
                    "registration_number": record["registration_number"],
                    "error": "Registration number already exists"
                })
            elif record["email"].lower() in existing_emails:
                duplicates.append({
                    "registration_number": record["registration_number"],
                    "error": "Email already exists"
                })
            else:
                new_records.append(record)
        
        return new_records, duplicates
    
    async def create_student_accounts(
        self,
        records: List[dict],
        upload_id: uuid.UUID
    ) -> Tuple[List[dict], List[dict]]:
        """
        Create user and student accounts for valid records.
        
        Args:
            records: Validated records
            upload_id: Upload history ID
        
        Returns:
            Tuple of (created_accounts, failed_accounts)
        """
        created = []
        failed = []
        
        for record in records:
            try:
                # Generate activation token
                token, expires = create_activation_token()
                
                # Create user
                user = User(
                    id=uuid.uuid4(),
                    email=record["email"].lower(),
                    role=UserRole.STUDENT,
                    is_active=False,
                    activation_token=token,
                    activation_expires=expires
                )
                self.db.add(user)
                await self.db.flush()
                
                # Create student profile
                student = Student(
                    id=uuid.uuid4(),
                    user_id=user.id,
                    registration_number=record["registration_number"],
                    name=record["name"],
                    email=record["email"].lower(),
                    course=record["course"],
                    branch=record["branch"],
                    year=record["year"],
                    batch=record.get("batch"),
                    phone=record.get("phone"),
                    cgpa=float(record["cgpa"]) if record.get("cgpa") else None
                )
                self.db.add(student)
                
                created.append({
                    "email": user.email,
                    "name": student.name,
                    "token": token,
                    "registration_number": student.registration_number
                })
                
            except Exception as e:
                failed.append({
                    "registration_number": record.get("registration_number"),
                    "error": str(e)
                })
        
        await self.db.commit()
        return created, failed
    
    async def send_activation_emails(
        self,
        accounts: List[dict]
    ) -> dict:
        """
        Send activation emails to created accounts.
        
        Args:
            accounts: List of account dicts with email, name, token
        
        Returns:
            Results dict with sent/failed counts
        """
        return await email_service.send_bulk_activation_emails(accounts)
    
    async def get_activation_stats(self) -> dict:
        """Get overall activation statistics."""
        total = await self.db.execute(
            select(func.count()).select_from(User).where(User.role == UserRole.STUDENT)
        )
        total_count = total.scalar()
        
        activated = await self.db.execute(
            select(func.count()).select_from(User).where(
                User.role == UserRole.STUDENT,
                User.is_active == True
            )
        )
        activated_count = activated.scalar()
        
        pending = await self.db.execute(
            select(func.count()).select_from(User).where(
                User.role == UserRole.STUDENT,
                User.is_active == False,
                User.activation_token.isnot(None)
            )
        )
        pending_count = pending.scalar()
        
        return {
            "total": total_count,
            "activated": activated_count,
            "pending": pending_count,
            "activation_rate": round(activated_count / total_count * 100, 1) if total_count > 0 else 0
        }
    
    async def create_upload_history(
        self,
        filename: str,
        file_size: int,
        total_records: int,
        valid_records: int,
        errors: List[dict],
        user_id: uuid.UUID
    ) -> UploadHistory:
        """Create upload history record."""
        history = UploadHistory(
            id=uuid.uuid4(),
            filename=filename,
            file_size=file_size,
            file_type=filename.split(".")[-1],
            status=UploadStatus.PROCESSING,
            total_records=total_records,
            valid_records=valid_records,
            error_records=len(errors),
            errors=errors,
            uploaded_by=user_id
        )
        self.db.add(history)
        await self.db.commit()
        return history
    
    async def update_upload_history(
        self,
        upload_id: uuid.UUID,
        status: UploadStatus,
        processed: int = 0,
        emails_sent: int = 0,
        emails_failed: int = 0
    ):
        """Update upload history status."""
        result = await self.db.execute(
            select(UploadHistory).where(UploadHistory.id == upload_id)
        )
        history = result.scalar_one_or_none()
        
        if history:
            history.status = status
            history.processed_records = processed
            history.emails_sent = emails_sent
            history.emails_failed = emails_failed
            history.completed_at = datetime.utcnow()
            await self.db.commit()
    
    async def get_upload_history(
        self,
        limit: int = 10,
        offset: int = 0
    ) -> List[UploadHistory]:
        """Get recent upload history."""
        result = await self.db.execute(
            select(UploadHistory)
            .order_by(UploadHistory.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return result.scalars().all()


def get_onboarding_service(db: AsyncSession) -> OnboardingService:
    """Factory function for OnboardingService."""
    return OnboardingService(db)
