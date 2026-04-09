"""Admin Router - Admin endpoints for jobs, students, rankings"""
from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_

from app.database import get_db
from app.models.user import User, UserRole
from app.models.job import Job, JobStatus
from app.models.student import Student
from app.models.enrollment import Enrollment, EnrollmentStatus
from app.schemas.job import JobCreate, JobUpdate, JobResponse, JobWeightsUpdate
from app.schemas.enrollment import ShortlistRequest, RankingListResponse
from app.core.auth import get_admin_user, get_full_admin
from app.services.onboarding import get_onboarding_service
from app.services.ranking import get_ranking_service
from app.services.export import get_export_service

router = APIRouter(prefix="/admin", tags=["Admin"])


# --- Student Management ---
@router.get("/students/template")
async def download_template(
    current_user: User = Depends(get_admin_user)
):
    """Download student upload template."""
    import pandas as pd
    from io import BytesIO
    from datetime import datetime
    
    # Create template dataframe
    df = pd.DataFrame(columns=[
        "registration_number", 
        "name", 
        "email", 
        "branch", 
        "course",
        "cgpa", 
        "phone"
    ])
    
    # Add a sample row to guide the user
    df.loc[0] = [
        "219301001", 
        "John Doe", 
        "john.doe@muj.manipal.edu", 
        "Computer Science", 
        "B.Tech",
        8.5, 
        "9876543210"
    ]
    
    # Save to BytesIO
    output = BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False)
    output.seek(0)
    
    headers = {
        'Content-Disposition': f'attachment; filename="student_upload_template.xlsx"'
    }
    return Response(
        content=output.getvalue(), 
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 
        headers=headers
    )


@router.post("/students/upload")
async def upload_students(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_full_admin)  # Only full admins can upload students
):
    """Bulk upload students from CSV/Excel."""
    content = await file.read()
    service = get_onboarding_service(db)
    
    valid, errors, total = await service.parse_upload_file(content, file.filename)
    if errors and not valid:
        return {"status": "error", "errors": errors}
    
    new_records, duplicates = await service.check_duplicates(valid)
    
    return {
        "status": "preview",
        "total": total,
        "valid": len(new_records),
        "duplicates": len(duplicates),
        "errors": errors,
        "preview": new_records[:100]
    }


@router.post("/students/process")
async def process_students(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_full_admin)  # Only full admins can process students
):
    """Process uploaded students and send activation emails."""
    content = await file.read()
    service = get_onboarding_service(db)
    
    valid, errors, total = await service.parse_upload_file(content, file.filename)
    new_records, _ = await service.check_duplicates(valid)
    
    history = await service.create_upload_history(
        file.filename, len(content), total, len(new_records), errors, current_user.id
    )
    
    created, failed = await service.create_student_accounts(new_records, history.id)
    email_results = await service.send_activation_emails(created)
    
    return {
        "status": "completed",
        "created": len(created),
        "failed": len(failed),
        "emails_sent": email_results["sent"],
        "emails_failed": email_results["failed"]
    }


@router.get("/students/activation-status")
async def get_activation_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Get activation statistics."""
    service = get_onboarding_service(db)
    return await service.get_activation_stats()


@router.get("/students/upload-history")
async def get_upload_history(
    limit: int = 10,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Get recent upload history."""
    from app.models.upload_history import UploadHistory
    
    result = await db.execute(
        select(UploadHistory)
        .order_by(UploadHistory.created_at.desc())
        .limit(limit)
    )
    uploads = result.scalars().all()
    
    return {
        "uploads": [
            {
                "id": str(u.id),
                "filename": u.filename,
                "total_records": u.total_records,
                "status": u.status.value,
                "errors": u.errors,
                "created_at": u.created_at.isoformat() if u.created_at else None
            }
            for u in uploads
        ]
    }


@router.post("/test-email")
async def send_test_email(
    to_email: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Send a test email to verify SMTP configuration."""
    from app.services.email import email_service
    import logging
    
    logger = logging.getLogger(__name__)
    logger.info(f"Attempting to send test email to {to_email}")
    
    try:
        success = await email_service.send_email(
            to_email=to_email,
            subject="Test Email from MUJ Placement Portal",
            html_content=f"<h1>Test Email</h1><p>This is a test email sent from the admin panel by {current_user.email}.</p><p>If you received this, SMTP is working correctly.</p>",
            text_content=f"Test Email\n\nThis is a test email sent from the admin panel by {current_user.email}.\nIf you received this, SMTP is working correctly."
        )
        
        if success:
            logger.info("Test email sent success signal.")
            return {"status": "success", "message": f"Test email sent to {to_email}"}
        else:
            logger.error("Test email returned failure signal.")
            raise HTTPException(status_code=500, detail="Email service returned failure. Check server logs.")
            
    except Exception as e:
        logger.error(f"Test email raised exception: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")


@router.post("/students/add")
async def add_individual_student(
    data: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_full_admin)  # Only full admins can add students
):
    """Add an individual student."""
    from app.models.user import User as UserModel, UserRole
    from app.core.security import create_activation_token
    from datetime import datetime, timedelta
    
    # Validate required fields
    required_fields = ["name", "email", "registration_number", "branch", "course"]
    for field in required_fields:
        if not data.get(field):
            raise HTTPException(status_code=400, detail=f"Missing required field: {field}")
            
    # Check if email already exists
    existing = await db.execute(
        select(UserModel).where(UserModel.email == data["email"])
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Check if registration number exists
    existing_reg = await db.execute(
        select(Student).where(Student.registration_number == data["registration_number"])
    )
    if existing_reg.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Registration number already exists")
    
    # Validate mobile number
    if data.get("mobile_number"):
        mobile = str(data["mobile_number"]).strip()
        if not mobile.isdigit() or len(mobile) != 10:
             raise HTTPException(status_code=400, detail="Mobile number must be exactly 10 digits")
             
    # Create user account
    activation_token, expires = create_activation_token()
    user = UserModel(
        email=data["email"].lower(),
        role=UserRole.STUDENT,
        is_active=False,
        activation_token=activation_token,
        activation_expires=expires
    )
    db.add(user)
    await db.flush()
    
    # Create student profile
    branch_val = data["branch"].upper().replace("/", "&")
    student = Student(
        user_id=user.id,
        name=data["name"].upper(),
        email=data["email"].lower(),
        registration_number=data["registration_number"].upper(),
        branch=branch_val,
        course=data.get("course", "B.Tech").upper(),
        phone=data.get("mobile_number"),
        cgpa=float(data["cgpa"]) if data.get("cgpa") else None,
        batch=data.get("batch", "").upper() if data.get("batch") else None,
        year=0  # Default to 0 since year field is no longer collected
    )
    db.add(student)
    await db.commit()
    
    # Send activation email
    try:
        service = get_onboarding_service(db)
        await service.send_activation_emails([{
            "email": user.email,
            "name": student.name,
            "token": user.activation_token,
            "registration_number": student.registration_number
        }])
        email_sent = True
    except Exception as e:
        # Log error but don't fail the operation
        import logging
        logging.error(f"Failed to send activation email to {data['email']}: {e}")
        email_sent = False
    
    return {
        "status": "created",
        "student_id": str(student.id),
        "email": data["email"],
        "activation_link": f"/activate?token={activation_token}",
        "email_sent": email_sent
    }


# --- Job Management ---
@router.post("/jobs", response_model=JobResponse)
async def create_job(
    data: JobCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_full_admin)  # Only full admins can create jobs
):
    """Create a new job posting."""
    try:
        payload = data.model_dump(mode='json')
        
        # Convert datetime strings back to datetime objects for SQLAlchemy
        from datetime import datetime
        if payload.get("enrollment_deadline"):
            payload["enrollment_deadline"] = datetime.fromisoformat(payload["enrollment_deadline"])
        if payload.get("interview_date"):
            payload["interview_date"] = datetime.fromisoformat(payload["interview_date"])
            
        # Standardize and Normalize data
        if payload.get("title"):
            payload["title"] = payload["title"].upper()
        if payload.get("company"):
            payload["company"] = payload["company"].upper()
            
        if payload.get("eligible_branches"):
            payload["eligible_branches"] = [
                b.upper().replace("/", "&") for b in payload["eligible_branches"]
            ]
            
        if payload.get("required_skills"):
            for s in payload["required_skills"]:
                if "name" in s:
                    s["name"] = s["name"].upper()
                    
        if payload.get("preferred_skills"):
            for s in payload["preferred_skills"]:
                if "name" in s:
                    s["name"] = s["name"].upper()
            
        print(f"DEBUG JOB PAYLOAD: {payload}")
        job = Job(
            **payload,
            created_by=current_user.id,
            status=JobStatus.DRAFT
        )
        db.add(job)
        await db.commit()
        await db.refresh(job)
        return job
    except Exception as e:
        import traceback
        traceback.print_exc()
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Job Creation Error: {str(e)}")


@router.get("/jobs", response_model=list[JobResponse])
async def list_jobs(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """List all jobs."""
    result = await db.execute(select(Job).order_by(Job.created_at.desc()))
    return result.scalars().all()


@router.post("/jobs/{job_id}/publish")
async def publish_job(
    job_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_full_admin)  # Only full admins can publish jobs
):
    """Publish a job."""
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job.status = JobStatus.ACTIVE
    from datetime import datetime
    job.published_at = datetime.utcnow()
    await db.commit()
    return {"status": "published"}


@router.delete("/jobs/{job_id}")
async def delete_job(
    job_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_full_admin)  # Only full admins can delete jobs
):
    """Delete a job and all its enrollments."""
    from app.models.enrollment import Enrollment
    
    # Check if job exists
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Delete all enrollments for this job first
    await db.execute(
        Enrollment.__table__.delete().where(Enrollment.job_id == job_id)
    )
    
    # Delete the job
    await db.delete(job)
    await db.commit()
    
    return {"status": "deleted", "message": f"Job '{job.title}' deleted successfully"}


# --- Rankings ---
@router.get("/jobs/{job_id}/rankings")
async def get_rankings(
    job_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Get ranked candidates for a job, including the current scoring weights."""
    print(f"DEBUG: get_rankings called for job {job_id}")
    
    # Fetch the job first to get its current weights
    job_result = await db.execute(select(Job).where(Job.id == job_id))
    job = job_result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    current_weights = {
        "skill_weight": job.skill_weight,
        "project_weight": job.project_weight,
        "internship_weight": job.internship_weight,
        "academic_weight": job.academic_weight,
        "trust_weight": job.trust_weight,
    }
    
    service = get_ranking_service(db)
    
    try:
        enrollments = await service.rank_job_candidates(job_id)
        print(f"DEBUG: rank_job_candidates returned {len(enrollments)} enrollments")
        
        result = []
        for e in enrollments:
            student = await db.get(Student, e.student_id)
            if not student:
                 print(f"DEBUG: Student ID {e.student_id} not found for enrollment {e.id}")
                 continue
            
            # Security check: skip if student not in admin's branch
            if current_user.role == UserRole.DEPARTMENT_ADMIN and student.branch != current_user.department_branch:
                continue

            print(f"DEBUG: Student data - Name: {student.name}, Course: {student.course}, Year: {student.year}, Batch: {student.batch}, CGPA: {student.cgpa}, Email: {student.email}")
                 
            result.append({
                "id": str(e.id),
                "rank": e.rank,
                "student_name": student.name if student else "",
                "registration_number": student.registration_number if student else "",
                "branch": student.branch if student else "",
                "course": student.course if student else "",
                "year": student.year if student else None,
                "batch": student.batch if student else "",
                "cgpa": float(student.cgpa) if student and student.cgpa else None,
                "active_backlogs": student.active_backlogs if student else 0,
                "email": student.email if student else "",
                "phone": student.phone if student else "",
                "total_score": float(e.total_score or 0),
                "skill_score": float(e.skill_score or 0),
                "project_score": float(e.project_score or 0),
                "internship_score": float(e.internship_score or 0),
                "academic_score": float(e.academic_score or 0),
                "trust_score": float(e.trust_score or 0),
                "status": e.status.value,
                "ai_recommendation": e.ai_recommendation,
                "ai_notes": e.ai_notes,
                "score_breakdown": e.score_breakdown or {},
                "shortlisted_at": e.shortlisted_at.isoformat() if e.shortlisted_at else None,
                "selected_at": e.selected_at.isoformat() if e.selected_at else None,
            })
        
        print(f"DEBUG: Returning {len(result)} rankings")
        return {"total": len(result), "rankings": result, "weights": current_weights}
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"DEBUG: Error in get_rankings: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/jobs/{job_id}/weights")
async def update_job_weights(
    job_id: UUID,
    data: JobWeightsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_full_admin)
):
    """
    Update the AI ranking weights for a specific job and force-recalculate all rankings.
    
    Weights must be integers summing to exactly 100.
    After saving, all enrolled students are re-ranked using the new weights.
    """
    # Verify job exists
    job_result = await db.execute(select(Job).where(Job.id == job_id))
    job = job_result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Update weights on the job record
    job.skill_weight = data.skill_weight
    job.project_weight = data.project_weight
    job.internship_weight = data.internship_weight
    job.academic_weight = data.academic_weight
    job.trust_weight = data.trust_weight
    
    from datetime import datetime
    job.updated_at = datetime.utcnow()
    
    await db.commit()
    await db.refresh(job)
    
    print(f"DEBUG: Weights updated for job {job_id}. Now recalculating rankings...")
    
    # Force-recalculate all rankings with the new weights
    service = get_ranking_service(db)
    enrollments = await service.rank_job_candidates(job_id, recalculate=True)
    
    print(f"DEBUG: Re-ranked {len(enrollments)} candidates with new weights.")
    
    return {
        "status": "success",
        "message": f"Weights updated and rankings recalculated for {len(enrollments)} candidates.",
        "weights_applied": {
            "skill_weight": job.skill_weight,
            "project_weight": job.project_weight,
            "internship_weight": job.internship_weight,
            "academic_weight": job.academic_weight,
            "trust_weight": job.trust_weight,
        },
        "candidates_ranked": len(enrollments),
    }


@router.post("/jobs/{job_id}/shortlist")
async def shortlist_candidates(
    job_id: UUID,
    data: ShortlistRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Shortlist selected candidates."""
    from datetime import datetime
    from sqlalchemy import func
    
    def get_enrollment_query(eid):
        query = select(Enrollment).join(Student, Enrollment.student_id == Student.id).where(Enrollment.id == eid)
        if current_user.role == UserRole.DEPARTMENT_ADMIN:
             query = query.where(Student.branch == current_user.department_branch)
        return query

    for eid in data.enrollment_ids:
        query = get_enrollment_query(eid)
        result = await db.execute(query)
        enrollment = result.scalar_one_or_none()
        
        if enrollment:
            if enrollment.status == EnrollmentStatus.SELECTED:
                if not enrollment.shortlisted_at:
                    enrollment.shortlisted_at = datetime.utcnow()
            else:
                enrollment.status = EnrollmentStatus.SHORTLISTED
                enrollment.shortlisted_at = datetime.utcnow()
    
    await db.flush()
    
    # Root-cause fix: recount total_shortlisted as all enrollments that
    # ever passed through the shortlist stage (shortlisted_at IS NOT NULL)
    # This covers students who were shortlisted then selected/rejected.
    shortlisted_count_result = await db.execute(
        select(func.count(Enrollment.id)).where(
            Enrollment.job_id == job_id,
            Enrollment.shortlisted_at.isnot(None)
        )
    )
    job_result = await db.execute(select(Job).where(Job.id == job_id))
    job = job_result.scalar_one_or_none()
    if job:
        job.total_shortlisted = shortlisted_count_result.scalar() or 0
    
    await db.commit()
    return {"status": "shortlisted", "count": len(data.enrollment_ids)}


@router.post("/jobs/{job_id}/select")
async def select_candidates(
    job_id: UUID,
    data: ShortlistRequest,  # Reusing schema - contains enrollment_ids
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Mark candidates as selected."""
    from datetime import datetime
    
    count = 0
    for eid in data.enrollment_ids:
        # Security check: join with Student and filter by branch if dept admin
        query = select(Enrollment).join(Student, Enrollment.student_id == Student.id).where(Enrollment.id == eid)
        if current_user.role == UserRole.DEPARTMENT_ADMIN:
             query = query.where(Student.branch == current_user.department_branch)
             
        result = await db.execute(query)
        enrollment = result.scalar_one_or_none()
        
        if enrollment:
            enrollment.status = EnrollmentStatus.SELECTED
            enrollment.selected_at = datetime.utcnow()
            if not enrollment.shortlisted_at:
                enrollment.shortlisted_at = datetime.utcnow()
            count += 1
    
    await db.commit()
    return {"status": "selected", "count": count}


@router.post("/jobs/{job_id}/revert-to-shortlisted")
async def revert_to_shortlisted(
    job_id: UUID,
    data: ShortlistRequest,  # Reusing schema - contains enrollment_ids
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Revert selected or rejected candidates back to shortlisted status."""
    from datetime import datetime
    
    count = 0
    for eid in data.enrollment_ids:
        # Security check
        query = select(Enrollment).join(Student, Enrollment.student_id == Student.id).where(Enrollment.id == eid)
        if current_user.role == UserRole.DEPARTMENT_ADMIN:
             query = query.where(Student.branch == current_user.department_branch)
             
        result = await db.execute(query)
        enrollment = result.scalar_one_or_none()
        
        if enrollment and enrollment.status in [EnrollmentStatus.SELECTED, EnrollmentStatus.REJECTED]:
            enrollment.status = EnrollmentStatus.SHORTLISTED
            enrollment.selected_at = None  # Clear selected timestamp
            if not enrollment.shortlisted_at:
                enrollment.shortlisted_at = datetime.utcnow()
            count += 1
    
    await db.commit()
    return {"status": "reverted_to_shortlisted", "count": count}


@router.post("/jobs/{job_id}/revert-to-applied")
async def revert_to_applied(
    job_id: UUID,
    data: ShortlistRequest,  # Reusing schema - contains enrollment_ids
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Revert candidates back to enrolled (applied) status."""
    count = 0
    for eid in data.enrollment_ids:
        # Security check
        query = select(Enrollment).join(Student, Enrollment.student_id == Student.id).where(Enrollment.id == eid)
        if current_user.role == UserRole.DEPARTMENT_ADMIN:
             query = query.where(Student.branch == current_user.department_branch)
        
        result = await db.execute(query)
        enrollment = result.scalar_one_or_none()
        
        if enrollment and enrollment.status != EnrollmentStatus.ENROLLED:
            enrollment.status = EnrollmentStatus.ENROLLED
            enrollment.shortlisted_at = None  # Clear shortlisted timestamp
            enrollment.selected_at = None  # Clear selected timestamp
            count += 1
    
    await db.commit()
    return {"status": "reverted_to_applied", "count": count}

@router.post("/jobs/{job_id}/reject")
async def reject_candidates(
    job_id: UUID,
    data: ShortlistRequest,  # Reusing schema - contains enrollment_ids
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Mark candidates as rejected."""
    from datetime import datetime
    
    count = 0
    for eid in data.enrollment_ids:
        # Security check
        query = select(Enrollment).join(Student, Enrollment.student_id == Student.id).where(Enrollment.id == eid)
        if current_user.role == UserRole.DEPARTMENT_ADMIN:
             query = query.where(Student.branch == current_user.department_branch)
        
        result = await db.execute(query)
        enrollment = result.scalar_one_or_none()
        
        if enrollment:
            # If student was shortlisted before, preserve the shortlisted_at flag
            # Also set shortlisted_at if they're being rejected after shortlisting process
            if enrollment.status == EnrollmentStatus.SHORTLISTED and not enrollment.shortlisted_at:
                enrollment.shortlisted_at = datetime.utcnow()
            enrollment.status = EnrollmentStatus.REJECTED
            count += 1
    
    await db.commit()
    return {"status": "rejected", "count": count}


@router.post("/jobs/{job_id}/select-by-upload")
async def select_by_upload(
    job_id: UUID,
    file: UploadFile = File(...),
    target_status: str = "selected",  # "shortlisted" or "selected"
    reject_others: bool = True,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """
    Upload Excel/CSV to update student status.
    Args:
        target_status: Status to apply to found students (default: "selected")
        reject_others: Whether to mark others as rejected (default: True)
    """
    from datetime import datetime
    import pandas as pd
    import io
    
    # Read file
    contents = await file.read()
    
    try:
        if file.filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(contents))
        else:
            df = pd.read_excel(io.BytesIO(contents))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid file format: {str(e)}")
    
    # Normalize column names
    df.columns = [col.lower().replace(' ', '_') for col in df.columns]
    
    # Get registration numbers from file
    if 'registration_number' in df.columns:
        selected_reg_numbers = set(df['registration_number'].astype(str).str.strip().str.upper())
    elif 'reg_no' in df.columns:
        selected_reg_numbers = set(df['reg_no'].astype(str).str.strip().str.upper())
    elif 'registration' in df.columns:
        selected_reg_numbers = set(df['registration'].astype(str).str.strip().str.upper())
    else:
        raise HTTPException(status_code=400, detail="File must have 'Registration Number' column")
    
    # Get all enrollments for this job
    query = (
        select(Enrollment, Student)
        .join(Student, Enrollment.student_id == Student.id)
        .where(Enrollment.job_id == job_id)
    )
    
    # Security check: Filter by branch for dept admins
    if current_user.role == UserRole.DEPARTMENT_ADMIN:
        query = query.where(Student.branch == current_user.department_branch)
        
    enrollments_result = await db.execute(query)
    
    updated_count = 0
    rejected_count = 0
    
    target_enum = EnrollmentStatus.SELECTED if target_status == "selected" else EnrollmentStatus.SHORTLISTED
    
    for enrollment, student in enrollments_result.fetchall():
        student_reg = student.registration_number.strip().upper() if student.registration_number else ""
        
        if student_reg in selected_reg_numbers:
            # Check for demotion prevention
            if target_enum == EnrollmentStatus.SHORTLISTED and enrollment.status == EnrollmentStatus.SELECTED:
                # If target is Shortlisted but student is Selected, keep Selected but ensure shortlisted_at
                if not enrollment.shortlisted_at:
                    enrollment.shortlisted_at = datetime.utcnow()
                updated_count += 1
                continue

            enrollment.status = target_enum
            if target_enum == EnrollmentStatus.SELECTED:
                enrollment.selected_at = datetime.utcnow()
                # Also ensure shortlisted_at is set if selected
                if not enrollment.shortlisted_at:
                     enrollment.shortlisted_at = datetime.utcnow()
            else:
                enrollment.shortlisted_at = datetime.utcnow()
            updated_count += 1
        elif reject_others:
            enrollment.status = EnrollmentStatus.REJECTED
            enrollment.rejected_at = datetime.utcnow()
            rejected_count += 1
    
    await db.commit()
    
    return {
        "status": "completed",
        "updated_count": updated_count,
        "rejected_count": rejected_count,
        "total_in_file": len(selected_reg_numbers)
    }


# --- Exports ---
from pydantic import BaseModel

class ExportRequest(BaseModel):
    columns: List[str] = None
    status_filter: List[str] = None  # Filter by status: shortlisted, selected, rejected

@router.post("/jobs/{job_id}/export")
async def export_shortlist(
    job_id: UUID,
    body: ExportRequest = None,
    format: str = "csv",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Export enrolled students with selected columns and optional status filter."""
    # Default columns if none specified
    columns = body.columns if body and body.columns else ["registration_number", "name", "branch", "cgpa", "status"]
    status_filter = body.status_filter if body and body.status_filter else None
    
    print(f"DEBUG: Exporting with columns: {columns}, status_filter: {status_filter}")
    
    service = get_export_service(db)
    data, filename = await service.export_enrollments(job_id, columns, format, status_filter)
    
    print(f"DEBUG: Export data length: {len(data)} bytes")
    
    content_type = "text/csv" if format == "csv" else "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    return Response(content=data, media_type=content_type, headers={
        "Content-Disposition": f"attachment; filename={filename}"
    })


# --- Student Management ---

@router.get("/students")
async def get_students(
    skip: int = 0,
    limit: int = 50,
    search: str = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """List students with search."""
    from sqlalchemy.orm import joinedload
    
    from sqlalchemy import func
    
    # Base query
    query = select(Student).options(joinedload(Student.user))
    count_query = select(func.count()).select_from(Student)
    
    if search:
        filters = or_(
            Student.name.ilike(f"%{search}%"),
            Student.registration_number.ilike(f"%{search}%"),
            Student.email.ilike(f"%{search}%")
        )
        query = query.where(filters)
        count_query = count_query.where(filters)
        
    # Get total count
    total = await db.scalar(count_query)
    
    # Get paginated results
    query = query.offset(skip).limit(limit).order_by(Student.created_at.desc())
    result = await db.execute(query)
    students = result.unique().scalars().all()
    
    # Return paginated response
    return {
        "total": total,
        "items": [
            {
                "id": str(s.id),
                "name": s.name,
                "registration_number": s.registration_number,
                "branch": s.branch,
                "course": s.course,
                "year": s.year,
                "email": s.email or (s.user.email if s.user else None),
                "phone": s.phone,
                "cgpa": float(s.cgpa) if s.cgpa else None,
                "is_active": s.user.is_active if s.user else False,
                "created_at": s.created_at.isoformat() if s.created_at else None
            }
            for s in students
        ]
    }


@router.delete("/students/{student_id}")
async def delete_student(
    student_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_full_admin)  # Only full admins can delete students
):
    """Delete student and their user account."""
    try:
        # Find student
        result = await db.execute(select(Student).where(Student.id == student_id))
        student = result.scalar_one_or_none()
        
        if not student:
            raise HTTPException(status_code=404, detail="Student not found")
            
        # Get user_id before deleting
        user_id = student.user_id
        
        # Explicit delete student first
        await db.delete(student)
        await db.flush()
        
        # Delete User if exists
        if user_id:
            user_result = await db.execute(select(User).where(User.id == user_id))
            user_to_delete = user_result.scalar_one_or_none()
            if user_to_delete:
                await db.delete(user_to_delete)
            
        await db.commit()
        return {"status": "success", "message": "Student deleted"}
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        print(f"Delete Failed: {e}") 
        raise HTTPException(status_code=500, detail=f"Delete failed: {str(e)}")


# --- Admin Management ---

@router.get("/admins")
async def list_admins(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_full_admin)
):
    """List all admin and department admin users."""
    result = await db.execute(
        select(User).where(
            User.role.in_([UserRole.ADMIN, UserRole.DEPARTMENT_ADMIN])
        ).order_by(User.created_at.desc())
    )
    admins = result.scalars().all()
    
    return {
        "admins": [
            {
                "id": str(a.id),
                "email": a.email,
                "role": a.role.value,
                "department_branch": a.department_branch,
                "is_active": a.is_active,
                "is_verified": a.is_verified,
                "created_at": a.created_at.isoformat() if a.created_at else None,
                "last_login": a.last_login.isoformat() if a.last_login else None,
            }
            for a in admins
        ]
    }


@router.post("/admins")
async def invite_admin(
    data: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_full_admin)
):
    """Invite a new admin or department admin."""
    from app.core.security import create_activation_token
    from app.services.email import email_service
    
    email = data.get("email", "").strip().lower()
    role = data.get("role", "").strip()
    branch = data.get("branch", "").strip() if data.get("branch") else None
    
    if not email:
        raise HTTPException(status_code=400, detail="Email is required")
    if role not in ["admin", "department_admin"]:
        raise HTTPException(status_code=400, detail="Role must be 'admin' or 'department_admin'")
    if role == "department_admin" and not branch:
        raise HTTPException(status_code=400, detail="Branch is required for department admin")
    
    # Check if email already exists
    existing = await db.execute(select(User).where(User.email == email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create activation token
    activation_token, expires = create_activation_token()
    
    # Create user
    user_role = UserRole.ADMIN if role == "admin" else UserRole.DEPARTMENT_ADMIN
    new_user = User(
        email=email,
        role=user_role,
        department_branch=branch.upper() if branch else None,
        is_active=False,
        is_verified=False,
        activation_token=activation_token,
        activation_expires=expires
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    
    # Send invitation email
    email_sent = False
    try:
        email_sent = await email_service.send_admin_invitation_email(
            to_email=email,
            role=role,
            activation_token=activation_token,
            branch=branch.upper() if branch else None
        )
    except Exception as e:
        print(f"Failed to send admin invitation email to {email}: {e}")
    
    return {
        "status": "invited",
        "id": str(new_user.id),
        "email": email,
        "role": role,
        "branch": branch,
        "email_sent": email_sent
    }


@router.delete("/admins/{user_id}")
async def delete_admin(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_full_admin)
):
    """Delete an admin or department admin user."""
    # Prevent self-deletion
    if str(current_user.id) == str(user_id):
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.role not in [UserRole.ADMIN, UserRole.DEPARTMENT_ADMIN]:
        raise HTTPException(status_code=400, detail="Can only delete admin or department admin users")
    
    await db.delete(user)
    await db.commit()
    
    return {"status": "deleted", "message": f"Admin {user.email} deleted successfully"}


@router.post("/admins/{user_id}/resend-invite")
async def resend_admin_invite(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_full_admin)
):
    """Resend invitation email to a pending admin."""
    from app.core.security import create_activation_token
    from app.services.email import email_service
    
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.role not in [UserRole.ADMIN, UserRole.DEPARTMENT_ADMIN]:
        raise HTTPException(status_code=400, detail="Can only resend invite to admin users")
    
    if user.is_active:
        raise HTTPException(status_code=400, detail="User is already active")
    
    # Generate new activation token
    activation_token, expires = create_activation_token()
    user.activation_token = activation_token
    user.activation_expires = expires
    await db.commit()
    
    # Send email
    email_sent = False
    try:
        email_sent = await email_service.send_admin_invitation_email(
            to_email=user.email,
            role=user.role.value,
            activation_token=activation_token,
            branch=user.department_branch
        )
    except Exception as e:
        print(f"Failed to resend invite to {user.email}: {e}")
    
    return {
        "status": "resent",
        "email": user.email,
        "email_sent": email_sent
    }

