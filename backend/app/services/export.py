"""
Export Service - Dynamic data export to CSV, Excel with nested field support
"""
import io
import uuid
from datetime import datetime
from typing import List, Dict, Optional
import pandas as pd
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.student import Student
from app.models.enrollment import Enrollment, EnrollmentStatus


class ExportService:
    """Service for exporting student data with nested field support."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def export_enrollments(
        self, job_id: uuid.UUID, fields: List[str], format: str = "csv", status_filter: List[str] = None
    ) -> tuple[bytes, str]:
        """Export job enrollments with selected fields and optional status filter."""
        query = select(Enrollment, Student).join(Student, Enrollment.student_id == Student.id).where(Enrollment.job_id == job_id)
        
        # Apply status filter if provided
        if status_filter:
            query = query.where(Enrollment.status.in_(status_filter))
        
        query = query.order_by(Enrollment.rank)
        result = await self.db.execute(query)
        
        data = []
        for enrollment, student in result.fetchall():
            row = self._build_row(student, enrollment, fields)
            data.append(row)
        
        return self._export(data, format)
    
    def _build_row(self, student, enrollment, fields) -> Dict:
        """Build export row from student and enrollment, handling nested fields."""
        row = {}
        
        for f in fields:
            # Basic student fields
            if hasattr(student, f):
                val = getattr(student, f)
                if val is not None:
                    row[f] = str(val)
                else:
                    row[f] = ""
            
            # Basic enrollment fields
            elif hasattr(enrollment, f):
                if f == "status" and enrollment.status == EnrollmentStatus.SELECTED:
                    row[f] = "Shortlisted, Selected"
                else:
                    val = getattr(enrollment, f)
                    if val is not None:
                        row[f] = str(val)
                    else:
                        row[f] = ""
            
            # 10th Education nested fields
            elif f == "10th_percentage":
                row[f] = str(student.education_10th.get("percentage", "")) if student.education_10th else ""
            elif f == "10th_board":
                row[f] = str(student.education_10th.get("board", "")) if student.education_10th else ""
            elif f == "10th_year":
                row[f] = str(student.education_10th.get("year", "")) if student.education_10th else ""
            elif f == "10th_school":
                row[f] = str(student.education_10th.get("school", "")) if student.education_10th else ""
            
            # 12th Education nested fields
            elif f == "12th_percentage":
                row[f] = str(student.education_12th.get("percentage", "")) if student.education_12th else ""
            elif f == "12th_board":
                row[f] = str(student.education_12th.get("board", "")) if student.education_12th else ""
            elif f == "12th_year":
                row[f] = str(student.education_12th.get("year", "")) if student.education_12th else ""
            elif f == "12th_school":
                row[f] = str(student.education_12th.get("school", "")) if student.education_12th else ""
            elif f == "12th_stream":
                row[f] = str(student.education_12th.get("stream", "")) if student.education_12th else ""
            
            # Skills nested fields
            elif f == "skills_list":
                skills = student.skills or []
                row[f] = ", ".join(s.get("name", "") for s in skills if s.get("name"))
            elif f == "skills_count":
                row[f] = str(len(student.skills or []))
            
            # Projects nested fields
            elif f == "projects_count":
                row[f] = str(len(student.projects or []))
            elif f == "projects_titles":
                projects = student.projects or []
                row[f] = ", ".join(p.get("title", "") for p in projects if p.get("title"))
            elif f == "projects_tech_stacks":
                projects = student.projects or []
                all_tech = []
                for p in projects:
                    tech = p.get("tech_stack", [])
                    if isinstance(tech, list):
                        all_tech.extend(tech)
                row[f] = ", ".join(set(all_tech))
            
            # Internships nested fields
            elif f == "internships_count":
                row[f] = str(len(student.internships or []))
            elif f == "internships_companies":
                internships = student.internships or []
                row[f] = ", ".join(i.get("company", "") for i in internships if i.get("company"))
            elif f == "internships_roles":
                internships = student.internships or []
                row[f] = ", ".join(i.get("role", "") for i in internships if i.get("role"))
            elif f == "internships_duration":
                # Calculate total months of internship experience
                internships = student.internships or []
                total_months = 0
                for i in internships:
                    start = i.get("start_date", "")
                    end = i.get("end_date", "")
                    if start and end:
                        try:
                            # Simple month difference calculation
                            start_parts = start.split("-")
                            end_parts = end.split("-")
                            if len(start_parts) >= 2 and len(end_parts) >= 2:
                                months = (int(end_parts[0]) - int(start_parts[0])) * 12 + (int(end_parts[1]) - int(start_parts[1]))
                                total_months += max(1, months)
                        except:
                            pass
                row[f] = str(total_months)
            
            # Certifications nested fields
            elif f == "certifications_count":
                row[f] = str(len(student.certifications or []))
            elif f == "certifications_list":
                certs = student.certifications or []
                row[f] = ", ".join(c.get("name", "") for c in certs if c.get("name"))
            
            # Awards nested fields
            elif f == "awards_count":
                row[f] = str(len(student.awards or []))
            elif f == "awards_list":
                awards = student.awards or []
                row[f] = ", ".join(a.get("title", "") for a in awards if a.get("title"))
            
            # Competitions nested fields
            elif f == "competitions_count":
                row[f] = str(len(student.competitions or []))
            elif f == "competitions_list":
                comps = student.competitions or []
                row[f] = ", ".join(c.get("name", "") for c in comps if c.get("name"))
            
            # Languages nested fields
            elif f == "languages_list":
                langs = student.languages or []
                row[f] = ", ".join(l.get("name", "") for l in langs if l.get("name"))
            
            # Date formatting for timestamps
            elif f == "shortlisted_at":
                row[f] = enrollment.shortlisted_at.strftime("%Y-%m-%d %H:%M") if enrollment.shortlisted_at else ""
            elif f == "selected_at":
                row[f] = enrollment.selected_at.strftime("%Y-%m-%d %H:%M") if enrollment.selected_at else ""
            elif f == "is_shortlisted":
                row[f] = "Yes" if enrollment.shortlisted_at else "No"
            elif f == "is_selected":
                row[f] = "Yes" if enrollment.selected_at else "No"
            
            else:
                row[f] = ""
        
        return row
    
    def _export(self, data: List[Dict], format: str) -> tuple[bytes, str]:
        """Export data to specified format."""
        if not data:
            return b"", f"export.{format}"
        
        df = pd.DataFrame(data)
        output = io.BytesIO()
        ts = datetime.now().strftime('%Y%m%d_%H%M%S')
        
        if format == "csv":
            df.to_csv(output, index=False, encoding='utf-8-sig')
            return output.getvalue(), f"export_{ts}.csv"
        elif format == "excel" or format == "xlsx":
            df.to_excel(output, index=False, engine='openpyxl')
            return output.getvalue(), f"export_{ts}.xlsx"
        return b"", "export.txt"
    
    async def export_students_by_ids(
        self, student_ids: List[str], fields: List[str], format: str = "csv"
    ) -> tuple[bytes, str]:
        """Export students by their IDs with selected fields."""
        from uuid import UUID
        
        # Convert string IDs to UUIDs
        uuids = []
        for sid in student_ids:
            try:
                uuids.append(UUID(sid))
            except:
                pass
        
        if not uuids:
            return b"", f"export.{format}"
        
        result = await self.db.execute(
            select(Student).where(Student.id.in_(uuids)).order_by(Student.name)
        )
        
        data = []
        for student in result.scalars().all():
            row = self._build_student_row(student, fields)
            data.append(row)
        
        return self._export(data, format)
    
    def _build_student_row(self, student, fields) -> Dict:
        """Build export row from student only (no enrollment)."""
        row = {}
        
        for f in fields:
            # Basic student fields
            if hasattr(student, f):
                val = getattr(student, f)
                if val is not None:
                    row[f] = str(val)
                else:
                    row[f] = ""
            
            # 10th Education nested fields
            elif f == "10th_percentage":
                row[f] = str(student.education_10th.get("percentage", "")) if student.education_10th else ""
            elif f == "10th_board":
                row[f] = str(student.education_10th.get("board", "")) if student.education_10th else ""
            elif f == "10th_year":
                row[f] = str(student.education_10th.get("year", "")) if student.education_10th else ""
            elif f == "10th_school":
                row[f] = str(student.education_10th.get("school", "")) if student.education_10th else ""
            
            # 12th Education nested fields
            elif f == "12th_percentage":
                row[f] = str(student.education_12th.get("percentage", "")) if student.education_12th else ""
            elif f == "12th_board":
                row[f] = str(student.education_12th.get("board", "")) if student.education_12th else ""
            elif f == "12th_year":
                row[f] = str(student.education_12th.get("year", "")) if student.education_12th else ""
            elif f == "12th_school":
                row[f] = str(student.education_12th.get("school", "")) if student.education_12th else ""
            elif f == "12th_stream":
                row[f] = str(student.education_12th.get("stream", "")) if student.education_12th else ""
            
            # Skills nested fields
            elif f == "skills_list":
                skills = student.skills or []
                row[f] = ", ".join(s.get("name", "") for s in skills if s.get("name"))
            elif f == "skills_count":
                row[f] = str(len(student.skills or []))
            
            # Projects nested fields
            elif f == "projects_count":
                row[f] = str(len(student.projects or []))
            elif f == "projects_titles":
                projects = student.projects or []
                row[f] = ", ".join(p.get("title", "") for p in projects if p.get("title"))
            elif f == "projects_tech_stacks":
                projects = student.projects or []
                all_tech = []
                for p in projects:
                    tech = p.get("tech_stack", [])
                    if isinstance(tech, list):
                        all_tech.extend(tech)
                row[f] = ", ".join(set(all_tech))
            
            # Internships nested fields
            elif f == "internships_count":
                row[f] = str(len(student.internships or []))
            elif f == "internships_companies":
                internships = student.internships or []
                row[f] = ", ".join(i.get("company", "") for i in internships if i.get("company"))
            elif f == "internships_roles":
                internships = student.internships or []
                row[f] = ", ".join(i.get("role", "") for i in internships if i.get("role"))
            elif f == "internships_duration":
                internships = student.internships or []
                total_months = 0
                for i in internships:
                    start = i.get("start_date", "")
                    end = i.get("end_date", "")
                    if start and end:
                        try:
                            start_parts = start.split("-")
                            end_parts = end.split("-")
                            if len(start_parts) >= 2 and len(end_parts) >= 2:
                                months = (int(end_parts[0]) - int(start_parts[0])) * 12 + (int(end_parts[1]) - int(start_parts[1]))
                                total_months += max(1, months)
                        except:
                            pass
                row[f] = str(total_months)
            
            # Certifications nested fields
            elif f == "certifications_count":
                row[f] = str(len(student.certifications or []))
            elif f == "certifications_list":
                certs = student.certifications or []
                row[f] = ", ".join(c.get("name", "") for c in certs if c.get("name"))
            
            # Awards nested fields
            elif f == "awards_count":
                row[f] = str(len(student.awards or []))
            elif f == "awards_list":
                awards = student.awards or []
                row[f] = ", ".join(a.get("title", "") for a in awards if a.get("title"))
            
            # Competitions nested fields
            elif f == "competitions_count":
                row[f] = str(len(student.competitions or []))
            elif f == "competitions_list":
                comps = student.competitions or []
                row[f] = ", ".join(c.get("name", "") for c in comps if c.get("name"))
            
            # Languages nested fields
            elif f == "languages_list":
                langs = student.languages or []
                row[f] = ", ".join(l.get("name", "") for l in langs if l.get("name"))
            
            # CGPA as Percentage (CGPA * 10)
            elif f == "cgpa_percentage":
                if student.cgpa is not None:
                    row[f] = f"{float(student.cgpa) * 10:.2f}%"
                else:
                    row[f] = ""
            
            else:
                row[f] = ""
        
        return row


def get_export_service(db: AsyncSession) -> ExportService:
    return ExportService(db)
