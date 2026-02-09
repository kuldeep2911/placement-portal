"""Jobs Router - Job listings and enrollment"""
from uuid import UUID
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.user import User
from app.models.job import Job, JobStatus
from app.models.student import Student
from app.models.enrollment import Enrollment, EnrollmentStatus
from app.schemas.job import JobResponse, JobListResponse
from app.schemas.enrollment import EnrollmentCreate, EnrollmentResponse
from app.core.auth import get_student_user

router = APIRouter(prefix="/jobs", tags=["Jobs"])


@router.get("", response_model=list[JobListResponse])
async def list_available_jobs(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """List active job postings for students."""
    result = await db.execute(
        select(Job).where(Job.status == JobStatus.ACTIVE).order_by(Job.created_at.desc())
    )
    return result.scalars().all()


# --- My Applications (MUST be BEFORE /{job_id} routes to avoid path conflicts) ---

@router.get("/my-applications")
async def get_my_applications(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Get all applications for the current student with job details."""
    print(f"DEBUG: get_my_applications called for user {current_user.id}")
    
    # Get student by user_id first
    student_result = await db.execute(
        select(Student).where(Student.user_id == current_user.id)
    )
    student = student_result.scalar_one_or_none()
    
    # Fallback: try by email if user_id lookup fails (case-insensitive)
    if not student:
        print(f"DEBUG: Student not found by user_id, trying email fallback: {current_user.email}")
        from sqlalchemy import func
        student_result = await db.execute(
            select(Student).where(func.lower(Student.email) == current_user.email.lower())
        )
        student = student_result.scalar_one_or_none()
        
        # If found by email, update the user_id link
        if student:
            print(f"DEBUG: Found student by email, updating user_id link")
            try:
                student.user_id = current_user.id
                await db.commit()
            except Exception as e:
                print(f"DEBUG: Failed to update user_id: {e}")
                await db.rollback()
    
    # Fallback 2: try by registration number extracted from email
    if not student:
        import re
        # Extract registration number from email like kuldeep.23fe10cai00512@...
        match = re.search(r'\.?(\d{2}[a-zA-Z]{2}\d{2}[a-zA-Z]{3}\d+)', current_user.email)
        if match:
            reg_num = match.group(1).upper()
            print(f"DEBUG: Trying registration number fallback: {reg_num}")
            from sqlalchemy import func
            student_result = await db.execute(
                select(Student).where(func.upper(Student.registration_number) == reg_num)
            )
            student = student_result.scalar_one_or_none()
            if student:
                print(f"DEBUG: Found student by registration number")
                try:
                    student.user_id = current_user.id
                    await db.commit()
                except Exception as e:
                    print(f"DEBUG: Failed to update user_id: {e}")
                    await db.rollback()
    
    if not student:
        print(f"DEBUG: Student not found for user {current_user.id}")
        raise HTTPException(status_code=404, detail="Student not found")
    
    print(f"DEBUG: Found student {student.id} - {student.name} (email: {student.email})")
    
    # Get enrollments with job details
    result = await db.execute(
        select(Enrollment, Job)
        .join(Job, Enrollment.job_id == Job.id)
        .where(Enrollment.student_id == student.id)
        .order_by(Enrollment.enrolled_at.desc())
    )
    enrollments = result.all()
    print(f"DEBUG: Found {len(enrollments)} enrollments for student {student.id}")
    
    applications = []
    for enrollment, job in enrollments:
        applications.append({
            "id": str(enrollment.id),
            "job_id": str(job.id),
            "job_title": job.title,
            "company": job.company,
            "location": job.location,
            "type": job.type.value if job.type else "job",
            "status": enrollment.status.value,
            "enrolled_at": enrollment.enrolled_at.isoformat() if enrollment.enrolled_at else None,
            "shortlisted_at": enrollment.shortlisted_at.isoformat() if enrollment.shortlisted_at else None,
            "selected_at": enrollment.selected_at.isoformat() if enrollment.selected_at else None,
            "rejected_at": enrollment.rejected_at.isoformat() if enrollment.rejected_at else None,
            "total_score": float(enrollment.total_score) if enrollment.total_score else 0,
            "rank": enrollment.rank,
            "percentile": float(enrollment.percentile) if enrollment.percentile else None,
            "skill_score": float(enrollment.skill_score) if enrollment.skill_score else 0,
            "project_score": float(enrollment.project_score) if enrollment.project_score else 0,
            "internship_score": float(enrollment.internship_score) if enrollment.internship_score else 0,
            "academic_score": float(enrollment.academic_score) if enrollment.academic_score else 0,
            "trust_score": float(enrollment.trust_score) if enrollment.trust_score else 0,
            "ai_recommendation": enrollment.ai_recommendation,
            "score_breakdown": enrollment.score_breakdown or {},
            "total_enrolled": job.total_enrolled or 0,
            "total_shortlisted": job.total_shortlisted or 0,
            "enrollment_deadline": job.enrollment_deadline.isoformat() if job.enrollment_deadline else None,
            "job_status": job.status.value if job.status else "active",
        })
    
    return applications


@router.get("/my-applications/{enrollment_id}")
async def get_application_details(
    enrollment_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Get detailed application info with score breakdown."""
    # Get student
    student_result = await db.execute(
        select(Student).where(Student.user_id == current_user.id)
    )
    student = student_result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Get enrollment with job
    result = await db.execute(
        select(Enrollment, Job)
        .join(Job, Enrollment.job_id == Job.id)
        .where(Enrollment.id == enrollment_id, Enrollment.student_id == student.id)
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Application not found")
    
    enrollment, job = row
    
    return {
        "id": str(enrollment.id),
        "job": {
            "id": str(job.id),
            "title": job.title,
            "company": job.company,
            "location": job.location,
            "type": job.type.value if job.type else "job",
            "description": job.description,
            "required_skills": job.required_skills or [],
            "enrollment_deadline": job.enrollment_deadline.isoformat() if job.enrollment_deadline else None,
            "status": job.status.value if job.status else "active",
            "total_enrolled": job.total_enrolled or 0,
            "total_shortlisted": job.total_shortlisted or 0,
        },
        "status": enrollment.status.value,
        "enrolled_at": enrollment.enrolled_at.isoformat() if enrollment.enrolled_at else None,
        "shortlisted_at": enrollment.shortlisted_at.isoformat() if enrollment.shortlisted_at else None,
        "selected_at": enrollment.selected_at.isoformat() if enrollment.selected_at else None,
        "scores": {
            "total": float(enrollment.total_score) if enrollment.total_score else 0,
            "skill": float(enrollment.skill_score) if enrollment.skill_score else 0,
            "project": float(enrollment.project_score) if enrollment.project_score else 0,
            "internship": float(enrollment.internship_score) if enrollment.internship_score else 0,
            "academic": float(enrollment.academic_score) if enrollment.academic_score else 0,
            "trust": float(enrollment.trust_score) if enrollment.trust_score else 0,
        },
        "rank": enrollment.rank,
        "percentile": float(enrollment.percentile) if enrollment.percentile else None,
        "score_breakdown": enrollment.score_breakdown or {},
        "ai_recommendation": enrollment.ai_recommendation,
        "ai_notes": enrollment.ai_notes,
        "profile_snapshot": enrollment.profile_snapshot,
        "custom_responses": enrollment.custom_responses,
    }


@router.delete("/my-applications/{enrollment_id}")
async def withdraw_application(
    enrollment_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Withdraw an application."""
    # Get student
    student_result = await db.execute(
        select(Student).where(Student.user_id == current_user.id)
    )
    student = student_result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Get enrollment
    result = await db.execute(
        select(Enrollment).where(
            Enrollment.id == enrollment_id,
            Enrollment.student_id == student.id
        )
    )
    enrollment = result.scalar_one_or_none()
    if not enrollment:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Can only withdraw if enrolled (not shortlisted/selected)
    if enrollment.status != EnrollmentStatus.ENROLLED:
        raise HTTPException(
            status_code=400, 
            detail="Cannot withdraw after being shortlisted or selected"
        )
    
    enrollment.status = EnrollmentStatus.WITHDRAWN
    
    # Update job count
    job_result = await db.execute(select(Job).where(Job.id == enrollment.job_id))
    job = job_result.scalar_one_or_none()
    if job and job.total_enrolled:
        job.total_enrolled = max(0, job.total_enrolled - 1)
    
    await db.commit()
    return {"message": "Application withdrawn successfully"}


# --- Job Details and Enrollment (AFTER /my-applications to avoid path conflicts) ---

@router.get("/{job_id}", response_model=JobResponse)
async def get_job_details(
    job_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Get job details."""
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@router.post("/{job_id}/enroll", response_model=EnrollmentResponse)
async def enroll_in_job(
    job_id: UUID,
    data: EnrollmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Enroll/apply for a job."""
    print(f"DEBUG: enroll_in_job called for job {job_id} by user {current_user.id}")
    
    # Get job
    job_result = await db.execute(select(Job).where(Job.id == job_id))
    job = job_result.scalar_one_or_none()
    if not job:
        print(f"DEBUG: Job {job_id} not found")
        raise HTTPException(status_code=400, detail="Enrollment not available")
    
    if not job.is_enrollment_open():
        print(f"DEBUG: Enrollment closed for job {job_id}. Status: {job.status}, Deadline: {job.enrollment_deadline}")
        raise HTTPException(status_code=400, detail="Enrollment not available")
    
    # Get student
    student_result = await db.execute(
        select(Student).where(Student.user_id == current_user.id)
    )
    student = student_result.scalar_one_or_none()
    if not student:
        print(f"DEBUG: Student profile not found for user {current_user.id}")
        raise HTTPException(status_code=404, detail="Student not found")
    
    print(f"DEBUG: Student {student.id} ({student.branch}) applying for job {job.title} (Eligible: {job.eligible_branches})")
    
    # Check eligibility
    if job.min_cgpa and (not student.cgpa or student.cgpa < job.min_cgpa):
        print(f"DEBUG: Eligibility failed - CGPA. Student: {student.cgpa}, Min: {job.min_cgpa}")
        raise HTTPException(status_code=400, detail="CGPA below minimum")
        
    if job.max_backlogs is not None and (student.active_backlogs or 0) > job.max_backlogs:
        print(f"DEBUG: Eligibility failed - Backlogs. Student: {student.active_backlogs}, Max: {job.max_backlogs}")
        raise HTTPException(status_code=400, detail="Too many backlogs")
        
    if job.eligible_branches:
        # Normalize for comparison
        student_branch = (student.branch or "").upper().replace("&", "/")
        job_branches = [b.upper().replace("&", "/") for b in job.eligible_branches]
        
        # Check if any part of student branch matches any eligible branch (partial match often useful)
        # But for strict matching:
        if student_branch not in job_branches:
            # Try looser match?
            print(f"DEBUG: Eligibility failed - Branch. Student: {student_branch}, Eligible: {job_branches}")
            raise HTTPException(status_code=400, detail="Branch not eligible")
    
    # Check batch eligibility (passing out year)
    if job.eligible_batch:
        student_batch = (student.batch or "").strip()
        job_batch = job.eligible_batch.strip()
        if student_batch != job_batch:
            print(f"DEBUG: Eligibility failed - Batch. Student: {student_batch}, Required: {job_batch}")
            raise HTTPException(status_code=400, detail=f"This job is only for batch {job_batch}")
    
    # Check existing enrollment
    existing = await db.execute(
        select(Enrollment).where(
            Enrollment.job_id == job_id, Enrollment.student_id == student.id
        )
    )
    if existing.scalar_one_or_none():
        print("DEBUG: Already enrolled")
        raise HTTPException(status_code=400, detail="Already enrolled")
    
    # Create enrollment
    print("DEBUG: Creating enrollment record...")
    enrollment = Enrollment(
        job_id=job_id,
        student_id=student.id,
        status=EnrollmentStatus.ENROLLED,
        custom_responses=data.custom_responses,
        profile_snapshot={
            "cgpa": str(student.cgpa) if student.cgpa else None,
            "skills": student.skills,
            "projects": student.projects,
            "internships": student.internships
        }
    )
    db.add(enrollment)
    
    # Update job count
    job.total_enrolled = (job.total_enrolled or 0) + 1
    
    await db.commit()
    await db.refresh(enrollment)
    return enrollment
