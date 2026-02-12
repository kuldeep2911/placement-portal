"""Documents Router - Secure document access"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.user import User, UserRole
from app.models.student import Student
from app.core.auth import get_current_active_user
from app.services.storage import storage_service
import logging

router = APIRouter(prefix="/documents", tags=["Documents"])
logger = logging.getLogger(__name__)

@router.get("/view")
async def view_document(
    path: str = Query(..., description="Path to the document"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Generate a short-lived signed URL for a document.
    Enforces ownership validation.
    """
    if not path:
        raise HTTPException(status_code=400, detail="Path is required")

    # 1. Authorization: Admin can view everything
    if current_user.role in [UserRole.ADMIN, UserRole.DEPARTMENT_ADMIN]:
        pass
    
    # 2. Authorization: Student can only view their own files
    elif current_user.role == UserRole.STUDENT:
        # Fetch student profile
        result = await db.execute(select(Student).where(Student.user_id == current_user.id))
        student = result.scalar_one_or_none()
        
        if not student:
            raise HTTPException(status_code=404, detail="Student profile not found")

        # Validate path ownership
        # Check standard fields
        if path in [student.resume_url, student.profile_photo_url]:
            pass
        elif student.education_10th and path == student.education_10th.get("marksheet_url"):
            pass
        elif student.education_12th and path == student.education_12th.get("marksheet_url"):
            pass
        else:
            # Check dynamic lists
            is_owned = False
            list_fields = [
                "internships", "projects", "certifications", "awards", 
                "publications", "competitions", "olympiads", "patents", "extra_curricular"
            ]
            

            for field in list_fields:
                items = getattr(student, field) or []
                for item in items:
                    # Check URL fields
                    for key in ["certificate_url", "image_url", "document_url", "file_url", "proof_url", "credential_url"]:
                        if item.get(key) == path:
                            is_owned = True
                            break
                    
                    # Check lists (images, screenshots)
                    if not is_owned:
                        for key in ["images", "screenshots"]:
                            if item.get(key) and isinstance(item[key], list) and path in item[key]:
                                is_owned = True
                                break
                    
                    if is_owned: 
                        break
                if is_owned: 
                    break
            
            if not is_owned:
                 # Check semester grades standard path naming convention as fallback?
                 # Or just deny. Strict validation requested.
                 logger.warning(f"Unauthorized document access attempt by user {current_user.id} for path {path}")
                 raise HTTPException(status_code=403, detail="You do not have permission to view this document")  

    else:
         # Other roles?
         raise HTTPException(status_code=403, detail="Unauthorized role")

    try:
        # 3. Generate Signed URL (Short expiry: 60s)
        print(f"DEBUG: Generating signed URL for {path}...", flush=True)
        signed_url = await storage_service.get_signed_url(path, expiry_seconds=60)
        
        if not signed_url:
            print(f"DEBUG: Failed to generate signed URL for {path}", flush=True)
            raise HTTPException(status_code=404, detail="File not found or could not be signed")
            
        print(f"DEBUG: Signed URL generated successfully", flush=True)
        return {"url": signed_url}
    except Exception as e:
        logger.error(f"Error generating signed URL: {e}", exc_info=True)
        print(f"ERROR: {e}", flush=True)
        raise HTTPException(status_code=500, detail=str(e))
