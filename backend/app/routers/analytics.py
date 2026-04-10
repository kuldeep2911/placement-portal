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


@router.get("/overview")
async def get_overview(
    current_user: User = Depends(get_admin_user)
):
    """
    Single endpoint for the Overview tab.
    Runs all queries concurrently (to avoid Vercel 10s Serverless timeout).
    CRITICAL PROD FIX: Uses a distinct AsyncSession for EACH concurrent task
    so they don't corrupt a shared connection.
    """
    import asyncio
    from app.database import AsyncSessionLocal
    
    branch_filter = get_branch_filter(current_user)

    # Helper function to spawn an independent session for parallel queries
    async def run_task(task_func_name, *args, **kwargs):
        async with AsyncSessionLocal() as session:
            service = get_analytics_service(session)
            func = getattr(service, task_func_name)
            return await func(*args, **kwargs)

    # Run safely in parallel with independent isolated sessions
    (
        dashboard,
        placement_funnel,
        branch_breakdown,
        top_companies,
        cgpa_distribution,
        skill_dist,
        activity,
    ) = await asyncio.gather(
        run_task('get_dashboard_stats', branch_filter=branch_filter),
        run_task('get_placement_funnel', branch_filter=branch_filter),
        run_task('get_branch_breakdown'),
        run_task('get_top_companies', branch_filter=branch_filter),
        run_task('get_cgpa_distribution', branch_filter=branch_filter),
        run_task('get_skill_distribution', branch_filter=branch_filter),
        run_task('get_recent_activity', branch_filter=branch_filter),
    )

    return {
        "dashboard": dashboard,
        "placement_funnel": placement_funnel,
        "branch_breakdown": branch_breakdown,
        "top_companies": top_companies,
        "cgpa_distribution": cgpa_distribution,
        "skill_distribution": skill_dist,
        "recent_activity": activity,
    }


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

    # Read raw bytes
    content_bytes = await file.read()
    filename = (file.filename or "").lower()

    # ── Root-cause fix: proper text extraction per file type ──────────────────
    # The old code did bytes.decode('utf-8') on PDFs, which passes through NUL
    # bytes (0x00) that are present in binary PDF streams. PostgreSQL TEXT
    # fields reject NUL bytes entirely. We must extract text properly.

    def sanitize(text: str) -> str:
        """Remove NUL bytes and other control chars illegal in PostgreSQL TEXT."""
        import re
        # Strip NUL and other non-printable ASCII control chars (keep \n \r \t)
        return re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', '', text)

    content_text = ""

    if filename.endswith(".pdf"):
        try:
            import io
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(content_bytes))
            pages = []
            for page in reader.pages:
                pages.append(page.extract_text() or "")
            content_text = "\n".join(pages)
        except Exception as pdf_err:
            # Fallback: strip all non-printable bytes and decode
            content_text = f"[PDF parse error: {pdf_err}] "
            content_text += content_bytes.decode('latin-1', errors='replace')

    elif filename.endswith(".docx"):
        try:
            import io
            import zipfile
            import xml.etree.ElementTree as ET
            # DOCX is a ZIP containing word/document.xml
            with zipfile.ZipFile(io.BytesIO(content_bytes)) as z:
                with z.open("word/document.xml") as doc_xml:
                    tree = ET.parse(doc_xml)
                    ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
                    texts = tree.findall('.//w:t', ns)
                    content_text = " ".join(t.text for t in texts if t.text)
        except Exception as docx_err:
            content_text = f"[DOCX parse error: {docx_err}]"

    else:
        # Plain text — try UTF-8, fall back to latin-1
        try:
            content_text = content_bytes.decode('utf-8')
        except UnicodeDecodeError:
            content_text = content_bytes.decode('latin-1', errors='replace')

    # Always sanitize — remove any remaining illegal PostgreSQL bytes
    content_text = sanitize(content_text)
    # ──────────────────────────────────────────────────────────────────────────

    # Save raw file blob to DB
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

    # Parse skills with Groq
    parser = get_jd_parser()
    skills = await parser.parse_text(content_text[:8000])  # limit to 8k chars for LLM

    # Save JobDescription record
    jd = JobDescription(
        title=title,
        company=company,
        year=year,
        file_url=f"/api/files/{stored_file.id}",
        raw_text=content_text[:5000],   # store first 5k chars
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
