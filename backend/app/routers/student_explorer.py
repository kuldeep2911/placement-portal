"""
Student Explorer Router - LLM-powered search for admins
Supports branch filtering for department admins
"""
from uuid import UUID
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime

from app.database import get_db
from app.models.user import User, UserRole
from app.models.student import Student
from app.core.auth import get_admin_user
from app.services.student_explorer import get_student_explorer_service


router = APIRouter(prefix="/admin/student-explorer", tags=["Student Explorer"])


class SearchRequest(BaseModel):
    query: str
    batch: Optional[str] = None
    page: int = 1
    page_size: int = 20


# Simple in-memory search log
_search_log: list = []


def get_branch_filter(user: User) -> Optional[str]:
    """Get branch filter for department admins. Returns None for full admins."""
    if user.role == UserRole.DEPARTMENT_ADMIN:
        return user.department_branch
    return None


@router.post("/clear-cache")
async def clear_search_cache(
    current_user: User = Depends(get_admin_user)
):
    """Clear the search log."""
    _search_log.clear()
    return {"message": "Search log cleared", "log_size": 0}


@router.post("/search")
async def search_students(
    request: SearchRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """
    Search students using natural language (semantic search).
    Department admins only see students from their branch.
    """
    service = get_student_explorer_service(db)
    branch_filter = get_branch_filter(current_user)
    
    # Log the search
    _search_log.append({
        "query": request.query,
        "timestamp": datetime.utcnow().isoformat(),
        "admin_id": str(current_user.id),
        "branch_filter": branch_filter
    })
    
    # Keep only last 100 searches in memory
    if len(_search_log) > 100:
        _search_log.pop(0)
    
    result = await service.search_students(
        query=request.query,
        page=request.page,
        page_size=request.page_size,
        branch_filter=branch_filter,
        batch_filter=request.batch
    )
    
    return result


@router.get("/students")
async def list_all_students(
    page: int = 1,
    page_size: int = 20,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """
    List all students with optional keyword search.
    Department admins only see students from their branch.
    """
    service = get_student_explorer_service(db)
    branch_filter = get_branch_filter(current_user)
    
    if search:
        return await service.search_students(search, page, page_size, branch_filter=branch_filter)

    # Manual listing for "All Students" (no search/filter)
    from sqlalchemy import select, func
    
    # Build base query
    base_query = select(Student)
    count_query = select(func.count(Student.id))
    
    # Apply branch filter for department admins
    if branch_filter:
        base_query = base_query.where(Student.branch == branch_filter)
        count_query = count_query.where(Student.branch == branch_filter)
    
    # Count
    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0
    
    # Fetch
    stmt = (
        base_query
        .order_by(Student.cgpa.desc().nullslast())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    result = await db.execute(stmt)
    students = result.scalars().all()
    
    from app.services.storage import storage_service
    import asyncio
    
    # optimize: fetch all signed urls in parallel
    results = []
    
    # 1. Prepare base student data
    for s in students:
        results.append({
            "id": str(s.id),
            "registration_number": s.registration_number,
            "name": s.name,
            "branch": s.branch,
            "course": s.course,
            "year": s.year,
            "batch": s.batch,
            "cgpa": float(s.cgpa) if s.cgpa is not None else None,
            "profile_photo_url": s.profile_photo_url,  # placeholder
        })
        
    # 2. Collect tasks for signing URLs
    tasks = []
    indices_to_update = []
    
    for i, s in enumerate(students):
        if s.profile_photo_url and not s.profile_photo_url.startswith("http"):
            tasks.append(storage_service.get_signed_url(s.profile_photo_url))
            indices_to_update.append(i)
            
    # 3. Execute in parallel
    if tasks:
        signed_urls = await asyncio.gather(*tasks)
        
        # 4. Update results
        for idx, url in zip(indices_to_update, signed_urls):
            if url:
                results[idx]["profile_photo_url"] = url
    
    return {
        "filters_used": {"branch": branch_filter} if branch_filter else {},
        "total_count": total_count,
        "results": results
    }


@router.get("/students/{student_id}")
async def get_student_details(
    student_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """
    Get complete student profile.
    Department admins can only view students from their branch.
    """
    service = get_student_explorer_service(db)
    branch_filter = get_branch_filter(current_user)
    
    profile = await service.get_student_profile(student_id)
    
    if not profile:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check branch access for department admins
    if branch_filter and profile.get("branch") != branch_filter:
        raise HTTPException(status_code=403, detail="Access denied: Student not in your branch")
    
    return profile


@router.get("/stats")
async def get_explorer_stats(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """
    Get statistics for the student explorer dashboard.
    Department admins see only their branch stats.
    """
    from sqlalchemy import func, select
    
    branch_filter = get_branch_filter(current_user)
    
    # Base query with optional branch filter
    base_filter = Student.branch == branch_filter if branch_filter else True
    
    # Total students
    total_result = await db.execute(
        select(func.count(Student.id)).where(base_filter)
    )
    total_students = total_result.scalar() or 0
    
    # By branch (single branch for dept admin, all for full admin)
    if branch_filter:
        by_branch = [{"branch": branch_filter, "count": total_students}]
    else:
        branch_result = await db.execute(
            select(Student.branch, func.count(Student.id))
            .group_by(Student.branch)
            .order_by(func.count(Student.id).desc())
        )
        by_branch = [{"branch": row[0], "count": row[1]} for row in branch_result.fetchall()]
    
    # By year
    year_result = await db.execute(
        select(Student.year, func.count(Student.id))
        .where(base_filter)
        .group_by(Student.year)
        .order_by(Student.year)
    )
    by_year = [{"year": row[0], "count": row[1]} for row in year_result.fetchall()]
    
    # Recent searches (filter by admin for dept admin)
    if branch_filter:
        recent_searches = [s for s in _search_log[-20:] if s.get("branch_filter") == branch_filter][-10:][::-1]
    else:
        recent_searches = _search_log[-10:][::-1]
    
    return {
        "total_students": total_students,
        "by_branch": by_branch,
        "by_year": by_year,
        "recent_searches": recent_searches,
        "branch_filter": branch_filter
    }


class ExportRequest(BaseModel):
    student_ids: list[str]
    columns: list[str] = None


from fastapi.responses import Response

@router.post("/export")
async def export_students(
    request: ExportRequest,
    format: str = "csv",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """
    Export selected students with specified columns.
    Department admins can only export students from their branch.
    """
    from app.services.export import get_export_service
    from sqlalchemy import select
    
    if not request.student_ids:
        raise HTTPException(status_code=400, detail="No students selected for export")
    
    branch_filter = get_branch_filter(current_user)
    
    # Verify all students belong to department admin's branch
    if branch_filter:
        result = await db.execute(
            select(Student.id, Student.branch)
            .where(Student.id.in_(request.student_ids))
        )
        for row in result.fetchall():
            if row[1] != branch_filter:
                raise HTTPException(
                    status_code=403, 
                    detail=f"Cannot export student from branch {row[1]}. Access limited to {branch_filter}."
                )
    
    # Default columns if none specified
    columns = request.columns or [
        "registration_number", "name", "email", "phone", 
        "branch", "course", "year", "cgpa"
    ]
    
    service = get_export_service(db)
    data, filename = await service.export_students_by_ids(request.student_ids, columns, format)
    
    content_type = "text/csv" if format == "csv" else "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    return Response(content=data, media_type=content_type, headers={
        "Content-Disposition": f"attachment; filename={filename}"
    })

