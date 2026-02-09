"""Analytics Router - Dashboard analytics with branch filtering for department admins"""
from typing import Optional
from fastapi import APIRouter, Depends, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User, UserRole
from app.models.file import StoredFile
from app.core.auth import get_admin_user
from app.services.analytics import get_analytics_service

router = APIRouter(prefix="/analytics", tags=["Analytics"])


def get_branch_filter(user: User) -> Optional[str]:
    """Get branch filter for department admins. Returns None for full admins."""
    if user.role == UserRole.DEPARTMENT_ADMIN:
        return user.department_branch
    return None


@router.get("/dashboard")
async def get_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Get dashboard overview stats. Department admins see branch-specific stats."""
    service = get_analytics_service(db)
    branch_filter = get_branch_filter(current_user)
    return await service.get_dashboard_stats(branch_filter=branch_filter)


@router.get("/skills/distribution")
async def get_skill_distribution(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Get skill distribution across students. Department admins see branch-specific data."""
    service = get_analytics_service(db)
    branch_filter = get_branch_filter(current_user)
    return await service.get_skill_distribution(branch_filter=branch_filter)


@router.get("/skills/demand")
async def get_skill_demand(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Get skill demand from job postings."""
    service = get_analytics_service(db)
    return await service.get_skill_demand()


@router.get("/activity")
async def get_recent_activity(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Get recent platform activity. Department admins see branch-specific activity."""
    service = get_analytics_service(db)
    branch_filter = get_branch_filter(current_user)
    return await service.get_recent_activity(branch_filter=branch_filter)


# --- JD Analysis Endpoints ---

@router.post("/jd/upload")
async def upload_job_description(
    file: UploadFile = File(...),
    year: int = 2024,
    title: str = "Unknown Role",
    company: str = "Unknown Company",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Upload and parse a Job Description for analysis."""
    from app.services.jd_parser import get_jd_parser
    from app.models.job_descriptions import JobDescription
    from app.config import settings

    # Read file content
    content_bytes = await file.read()
    
    # Save to DB (StoredFile)
    stored_file = StoredFile(
        filename=f"jd_{year}_{file.filename}",
        content_type=file.content_type or 'text/plain',
        data=content_bytes,
        size_bytes=len(content_bytes),
        owner_id=current_user.id
    )
    db.add(stored_file)
    await db.commit()
    await db.refresh(stored_file)
        
    # Extract text content (Basic support for text files)
    try:
        content_text = content_bytes.decode('utf-8', errors='ignore')
    except Exception as e:
        content_text = f"Error reading file content: {e}"

    # Parse with Groq
    parser = get_jd_parser()
    skills = await parser.parse_text(content_text)
    
    # Save to DB (JobDescription)
    jd = JobDescription(
        title=title,
        company=company,
        year=year,
        file_url=f"/api/files/{stored_file.id}",
        raw_text=content_text[:5000],  # Store first 5k chars only
        skills_extracted=skills
    )
    db.add(jd)
    await db.commit()
    
    return {"status": "success", "skills_count": len(skills), "id": str(jd.id)}


@router.get("/jd/list")
async def list_job_descriptions(
    year: int = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """List uploaded Job Descriptions."""
    from app.models.job_descriptions import JobDescription
    from sqlalchemy import select
    
    query = select(JobDescription).order_by(JobDescription.created_at.desc())
    if year:
        query = query.where(JobDescription.year == year)
        
    result = await db.execute(query)
    jds = result.scalars().all()
    return jds


@router.delete("/jd/{jd_id}")
async def delete_job_description(
    jd_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Delete a Job Description."""
    from app.models.job_descriptions import JobDescription
    from sqlalchemy import select
    import uuid
    
    result = await db.execute(select(JobDescription).where(JobDescription.id == uuid.UUID(jd_id)))
    jd = result.scalar_one_or_none()
    
    if jd:
        await db.delete(jd)
        await db.commit()
        return {"status": "deleted"}
    return {"status": "not_found"}


@router.get("/gap-analysis")
async def get_skill_gap_analysis(
    year: int = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Get skill gap analysis report."""
    service = get_analytics_service(db)
    branch_filter = get_branch_filter(current_user)
    return await service.get_skill_gap_analysis(year, branch_filter=branch_filter)


@router.get("/trends")
async def get_skill_trends(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Get year-wise skill trends."""
    service = get_analytics_service(db)
    return await service.get_year_wise_trends()
