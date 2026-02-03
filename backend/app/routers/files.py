"""Files Router - Serve files from Database"""
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import uuid

from app.database import get_db
from app.models.file import StoredFile

router = APIRouter(prefix="/files", tags=["Files"])

@router.get("/{file_id}")
async def get_file(
    file_id: uuid.UUID,
    db: AsyncSession = Depends(get_db)
):
    """Serve a file from the database."""
    result = await db.execute(select(StoredFile).where(StoredFile.id == file_id))
    file_record = result.scalar_one_or_none()
    
    if not file_record:
        raise HTTPException(status_code=404, detail="File not found")
    
    return Response(
        content=file_record.data,
        media_type=file_record.content_type,
        headers={
            "Content-Disposition": f'inline; filename="{file_record.filename}"',
            "Cache-Control": "public, max-age=3600"
        }
    )
