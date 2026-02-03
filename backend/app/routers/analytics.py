"""Analytics Router - Dashboard analytics"""
from fastapi import APIRouter, Depends, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.core.auth import get_admin_user
from app.services.analytics import get_analytics_service

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/dashboard")
async def get_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Get dashboard overview stats."""
    service = get_analytics_service(db)
    return await service.get_dashboard_stats()


@router.get("/skills/distribution")
async def get_skill_distribution(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Get skill distribution across students."""
    service = get_analytics_service(db)
    return await service.get_skill_distribution()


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
    """Get recent platform activity."""
    service = get_analytics_service(db)
    return await service.get_recent_activity()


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
    import shutil
    import os
    from app.config import settings

    # Save file
    safe_filename = f"jd_{year}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, safe_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Read text content (Basic support for now, expand later for PDF/Docx)
    content = ""
    try:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read()
    except Exception as e:
        content = f"Error reading file: {e}"

    # Parse with Groq
    parser = get_jd_parser()
    skills = await parser.parse_text(content)
    
    # Save to DB
    jd = JobDescription(
        title=title,
        company=company,
        year=year,
        file_url=f"/uploads/{safe_filename}",
        raw_text=content[:5000],  # Store first 5k chars only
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
    return await service.get_skill_gap_analysis(year)


@router.get("/trends")
async def get_skill_trends(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Get year-wise skill trends."""
    service = get_analytics_service(db)
    return await service.get_year_wise_trends()
