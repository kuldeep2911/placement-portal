"""Students Router - Student profile endpoints with section-based updates"""
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import os
import shutil

from app.database import get_db
from app.models.user import User
from app.models.student import Student
from app.models.file import StoredFile
from app.schemas.student import (
    StudentResponse, 
    BasicDetailsUpdate, AcademicDetailsUpdate,
    InternshipsUpdate, SkillsUpdate, LanguagesUpdate,
    ProjectsUpdate, AwardsUpdate, CertificationsUpdate,
    CompetitionsUpdate, OlympiadsUpdate, PatentsUpdate,
    PublicationsUpdate, ExtraCurricularUpdate
)
from app.core.auth import get_student_user
from app.services.credibility import credibility_service
from app.config import settings

router = APIRouter(prefix="/student", tags=["Student Profile"])

UPLOAD_DIR = getattr(settings, 'UPLOAD_DIR', 'uploads')


async def get_student_profile(db: AsyncSession, user_id: uuid.UUID) -> Student:
    """Helper to get student profile and sign any private file URLs."""
    from app.services.storage import storage_service
    
    result = await db.execute(
        select(Student).where(Student.user_id == user_id)
    )
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
        
    # Sign private URLs if they exist (Parallelized)
    import asyncio
    tasks = []
    
    # Helper for no-op
    async def no_op():
        return None

    # 1. Collect tasks
    if student.resume_url and not student.resume_url.startswith("http"):
        tasks.append(storage_service.get_signed_url(student.resume_url))
    else:
        tasks.append(no_op())
        
    if student.profile_photo_url and not student.profile_photo_url.startswith("http"):
        tasks.append(storage_service.get_signed_url(student.profile_photo_url))
    else:
        tasks.append(no_op())
        
    # 2. Execute
    results = await asyncio.gather(*tasks)
    
    # 3. Assign results
    resume_signed, photo_signed = results
    
    if resume_signed:
        student.resume_url = resume_signed
        
    if photo_signed:
        student.profile_photo_url = photo_signed

    # Sign Education Documents (Serial for now to avoid complexity with JSONB updates in this helper)
    # Note: We can optimize this to be parallel later if needed, but this is a single profile fetch.
    if student.education_10th:
        edu_10th = dict(student.education_10th)
        if edu_10th.get("marksheet_url") and not edu_10th["marksheet_url"].startswith("http"):
            edu_10th["marksheet_url"] = await storage_service.get_signed_url(edu_10th["marksheet_url"])
            student.education_10th = edu_10th

    if student.education_12th:
        edu_12th = dict(student.education_12th)
        if edu_12th.get("marksheet_url") and not edu_12th["marksheet_url"].startswith("http"):
            edu_12th["marksheet_url"] = await storage_service.get_signed_url(edu_12th["marksheet_url"])
            student.education_12th = edu_12th

    # Sign URLs in dynamic lists
    list_fields = [
        "internships", "projects", "certifications", "awards", 
        "publications", "competitions", "olympiads", "patents", "extra_curricular"
    ]
    
    for field in list_fields:
        items = getattr(student, field) or []
        updated_items = []
        is_updated = False
        
        for item in items:
            item_copy = dict(item)
            # Check for certificate_url
            if item_copy.get("certificate_url") and not item_copy["certificate_url"].startswith("http"):
                item_copy["certificate_url"] = await storage_service.get_signed_url(item_copy["certificate_url"])
                is_updated = True
            
            # Check for image_url or document_url (if any)
            for key in ["image_url", "document_url", "file_url"]:
                if item_copy.get(key) and not item_copy[key].startswith("http"):
                    item_copy[key] = await storage_service.get_signed_url(item_copy[key])
                    is_updated = True
                    
            # Check for list of images/screenshots
            if item_copy.get("images") and isinstance(item_copy["images"], list):
                signed_images = []
                for img_path in item_copy["images"]:
                    if img_path and not img_path.startswith("http"):
                        signed_img = await storage_service.get_signed_url(img_path)
                        if signed_img:
                            signed_images.append(signed_img)
                    else:
                        signed_images.append(img_path)
                item_copy["images"] = signed_images

            # Check for screenshots (specifically for projects)
            if item_copy.get("screenshots") and isinstance(item_copy["screenshots"], list):
                signed_screenshots = []
                for img_path in item_copy["screenshots"]:
                    if img_path and not img_path.startswith("http"):
                        signed_img = await storage_service.get_signed_url(img_path)
                        if signed_img:
                            signed_screenshots.append(signed_img)
                            is_updated = True
                    else:
                        signed_screenshots.append(img_path)
                item_copy["screenshots"] = signed_screenshots
                
            updated_items.append(item_copy)
            
        if is_updated:
            setattr(student, field, updated_items)
            
    return student


@router.get("/profile", response_model=StudentResponse)
async def get_my_profile(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Get current student's full profile."""
    student = await get_student_profile(db, current_user.id)
    return student


# ============== Section Update Endpoints ==============

@router.put("/profile/basic", response_model=StudentResponse)
async def update_basic_details(
    data: BasicDetailsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Update basic personal details (DOB, gender, contact, links)."""
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Handle date of birth conversion
    if 'date_of_birth' in update_data and update_data['date_of_birth']:
        try:
            update_data['date_of_birth'] = datetime.fromisoformat(update_data['date_of_birth'])
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format for date_of_birth")
    
    for field, value in update_data.items():
        setattr(student, field, value)
    
    student.profile_completion = student.calculate_profile_completion()
    student.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(student)
    return student


@router.put("/profile/academic", response_model=StudentResponse)
async def update_academic_details(
    data: AcademicDetailsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Update academic details (10th, 12th, semester grades)."""
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    if data.education_10th:
        student.education_10th = data.education_10th.model_dump()
    
    if data.education_12th:
        student.education_12th = data.education_12th.model_dump()
    
    if data.semester_grades:
        student.semester_grades = data.semester_grades
    
    student.profile_completion = student.calculate_profile_completion()
    student.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(student)
    return student


@router.put("/profile/internships", response_model=StudentResponse)
async def update_internships(
    data: InternshipsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Update internships/work experience."""
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    # Assign IDs to new entries
    processed = []
    for item in data.internships:
        item_dict = item.model_dump()
        if not item_dict.get('id'):
            item_dict['id'] = str(uuid.uuid4())
        processed.append(item_dict)
    
    student.internships = processed
    student.profile_completion = student.calculate_profile_completion()
    await credibility_service.update_student_trust_score(student)
    student.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(student)
    return student


@router.put("/profile/skills", response_model=StudentResponse)
async def update_skills(
    data: SkillsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Update technical skills."""
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    processed = []
    for item in data.skills:
        item_dict = item.model_dump()
        if not item_dict.get('id'):
            item_dict['id'] = str(uuid.uuid4())
        item_dict['name'] = item_dict['name'].upper()
        processed.append(item_dict)
    
    student.skills = processed
    student.profile_completion = student.calculate_profile_completion()
    await credibility_service.update_student_trust_score(student)
    student.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(student)
    return student


@router.put("/profile/languages", response_model=StudentResponse)
async def update_languages(
    data: LanguagesUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Update spoken languages."""
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    student.languages = [item.model_dump() for item in data.languages]
    student.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(student)
    return student


@router.put("/profile/projects", response_model=StudentResponse)
async def update_projects(
    data: ProjectsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Update projects."""
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    processed = []
    for item in data.projects:
        item_dict = item.model_dump()
        if not item_dict.get('id'):
            item_dict['id'] = str(uuid.uuid4())
        item_dict['title'] = item_dict['title'].upper()
        item_dict['tech_stack'] = [t.upper() for t in item_dict.get('tech_stack', [])]
        processed.append(item_dict)
    
    student.projects = processed
    student.profile_completion = student.calculate_profile_completion()
    await credibility_service.update_student_trust_score(student)
    student.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(student)
    return student


@router.put("/profile/awards", response_model=StudentResponse)
async def update_awards(
    data: AwardsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Update awards and recognitions."""
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    processed = []
    for item in data.awards:
        item_dict = item.model_dump()
        if not item_dict.get('id'):
            item_dict['id'] = str(uuid.uuid4())
        processed.append(item_dict)
    
    student.awards = processed
    student.profile_completion = student.calculate_profile_completion()
    student.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(student)
    return student


@router.put("/profile/certifications", response_model=StudentResponse)
async def update_certifications(
    data: CertificationsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Update certifications."""
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    processed = []
    for item in data.certifications:
        item_dict = item.model_dump()
        if not item_dict.get('id'):
            item_dict['id'] = str(uuid.uuid4())
        processed.append(item_dict)
    
    student.certifications = processed
    student.profile_completion = student.calculate_profile_completion()
    student.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(student)
    return student


@router.put("/profile/competitions", response_model=StudentResponse)
async def update_competitions(
    data: CompetitionsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Update competitions."""
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    processed = []
    for item in data.competitions:
        item_dict = item.model_dump()
        if not item_dict.get('id'):
            item_dict['id'] = str(uuid.uuid4())
        processed.append(item_dict)
    
    student.competitions = processed
    student.profile_completion = student.calculate_profile_completion()
    student.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(student)
    return student


@router.put("/profile/olympiads", response_model=StudentResponse)
async def update_olympiads(
    data: OlympiadsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Update olympiads and test scores."""
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    processed = []
    for item in data.olympiads:
        item_dict = item.model_dump()
        if not item_dict.get('id'):
            item_dict['id'] = str(uuid.uuid4())
        processed.append(item_dict)
    
    student.olympiads = processed
    student.profile_completion = student.calculate_profile_completion()
    student.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(student)
    return student


@router.put("/profile/patents", response_model=StudentResponse)
async def update_patents(
    data: PatentsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Update patents."""
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    processed = []
    for item in data.patents:
        item_dict = item.model_dump()
        if not item_dict.get('id'):
            item_dict['id'] = str(uuid.uuid4())
        processed.append(item_dict)
    
    student.patents = processed
    student.profile_completion = student.calculate_profile_completion()
    student.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(student)
    return student


@router.put("/profile/publications", response_model=StudentResponse)
async def update_publications(
    data: PublicationsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Update publications."""
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    processed = []
    for item in data.publications:
        item_dict = item.model_dump()
        if not item_dict.get('id'):
            item_dict['id'] = str(uuid.uuid4())
        processed.append(item_dict)
    
    student.publications = processed
    student.profile_completion = student.calculate_profile_completion()
    student.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(student)
    return student


@router.put("/profile/extracurricular", response_model=StudentResponse)
async def update_extracurricular(
    data: ExtraCurricularUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Update extra-curricular activities."""
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    processed = []
    for item in data.extra_curricular:
        item_dict = item.model_dump()
        if not item_dict.get('id'):
            item_dict['id'] = str(uuid.uuid4())
        processed.append(item_dict)
    
    student.extra_curricular = processed
    student.profile_completion = student.calculate_profile_completion()
    student.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(student)
    return student


# ============== File Upload Endpoints ==============

@router.post("/profile/resume")
async def upload_resume(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Upload resume (PDF only) to Supabase (Private)."""
    from app.services.storage import storage_service
    
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    # Validate file type
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed for resume")
    
    # Upload to Supabase (Private bucket)
    # Path: resumes/{user_id}.pdf
    file_path = f"resumes/{current_user.id}.pdf"
    await storage_service.upload_file(file, file_path, content_type="application/pdf")
    
    # Update student record with PATH (not public URL)
    student.resume_url = file_path
    student.resume_uploaded_at = datetime.utcnow()
    student.profile_completion = student.calculate_profile_completion()
    student.updated_at = datetime.utcnow()
    await db.commit()
    
    # Return signed URL for immediate display
    signed_url = await storage_service.get_signed_url(file_path)
    return {"url": signed_url, "uploaded_at": student.resume_uploaded_at}


@router.post("/profile/photo")
async def upload_photo(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Upload profile photo (JPG/PNG/WEBP) to Supabase (Private)."""
    from app.services.storage import storage_service
    
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    # Validate file type
    allowed_extensions = ['.jpg', '.jpeg', '.png', '.webp']
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed_extensions:
        raise HTTPException(
            status_code=400, 
            detail=f"Only image files are allowed: {', '.join(allowed_extensions)}"
        )
    
    # Upload to Supabase
    # Path: photos/{user_id}{ext}
    file_path = f"photos/{current_user.id}{ext}"
    await storage_service.upload_file(file, file_path, content_type=file.content_type)
    
    # Update student record with PATH
    student.profile_photo_url = file_path
    student.profile_completion = student.calculate_profile_completion()
    student.updated_at = datetime.utcnow()
    await db.commit()
    
    # Return signed URL for immediate display
    signed_url = await storage_service.get_signed_url(file_path)
    return {"message": "Photo uploaded successfully", "url": signed_url}


@router.post("/profile/upload")
async def upload_document(
    file: UploadFile = File(...),
    category: str = "documents",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Upload a document to Supabase (Private)."""
    from app.services.storage import storage_service
    
    student = await get_student_profile(db, current_user.id)
    
    if student.is_profile_frozen:
        raise HTTPException(status_code=403, detail="Profile is frozen")
    
    # Validate file type
    allowed_extensions = ['.pdf', '.jpg', '.jpeg', '.png', '.webp']
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed_extensions:
        raise HTTPException(
            status_code=400, 
            detail=f"File type not allowed. Allowed: {', '.join(allowed_extensions)}"
        )
    
    # Upload to Supabase
    # Path: documents/{user_id}/{category}_{filename}
    clean_filename = f"{category}_{file.filename}".replace(" ", "_")
    file_path = f"documents/{current_user.id}/{clean_filename}"
    await storage_service.upload_file(file, file_path, content_type=file.content_type)
    
    return {"path": file_path, "filename": file.filename, "category": category}


# ============== Applications Endpoint ==============

@router.get("/applications")
async def get_my_applications(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_student_user)
):
    """Get all job applications for the current student with status."""
    from app.models.enrollment import Enrollment
    from app.models.job import Job
    
    # Get student profile
    student = await get_student_profile(db, current_user.id)
    
    # Get all enrollments with job details
    result = await db.execute(
        select(Enrollment, Job)
        .join(Job, Enrollment.job_id == Job.id)
        .where(Enrollment.student_id == student.id)
        .order_by(Enrollment.enrolled_at.desc())
    )
    rows = result.all()
    
    applications = []
    for enrollment, job in rows:
        applications.append({
            "id": str(enrollment.id),
            "job_id": str(job.id),
            "job_title": job.title,
            "company": job.company,
            "location": job.location or "Remote",
            "status": enrollment.status.value,
            "applied_at": enrollment.enrolled_at.isoformat() if enrollment.enrolled_at else None,
            "shortlisted_at": enrollment.shortlisted_at.isoformat() if enrollment.shortlisted_at else None,
            "selected_at": enrollment.selected_at.isoformat() if enrollment.selected_at else None,
            "rank": enrollment.rank,
            "total_score": float(enrollment.total_score) if enrollment.total_score else 0,
        })
    
    return applications
