"""
Authentication dependencies
FastAPI dependencies for auth and role-based access control
"""
from typing import Optional, List
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.user import User, UserRole
from app.core.security import decode_token

# OAuth2 scheme for token extraction
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)


async def get_current_user(
    token: Optional[str] = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db)
) -> Optional[User]:
    """
    Get the current authenticated user from JWT token.
    
    Returns None if no token or invalid token.
    Use get_current_active_user for required auth.
    """
    if not token:
        return None
    
    payload = decode_token(token)
    if not payload:
        return None
    
    user_id = payload.get("sub")
    if not user_id:
        return None
    
    # Get user from database
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    
    return user


async def get_current_active_user(
    current_user: Optional[User] = Depends(get_current_user)
) -> User:
    """
    Get the current authenticated and active user.
    
    Raises 401 if not authenticated or inactive.
    """
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not current_user.is_active:
        print(f"DEBUG: Auth failed - User {current_user.id} is inactive", flush=True)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is not activated",
        )
    
    return current_user


def require_role(allowed_roles: List[UserRole]):
    """
    Dependency factory for role-based access control.
    
    Usage:
        @router.get("/admin-only")
        async def admin_endpoint(
            user: User = Depends(require_role([UserRole.ADMIN]))
        ):
            ...
    """
    async def role_checker(
        current_user: User = Depends(get_current_active_user)
    ) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        return current_user
    
    return role_checker


# ============== Admin Dependencies ==============

async def get_admin_user(
    current_user: User = Depends(get_current_active_user)
) -> User:
    """
    Require any admin role (full admin or department admin).
    Use for read operations that both admin types can access.
    """
    if current_user.role not in [UserRole.ADMIN, UserRole.DEPARTMENT_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user


async def get_full_admin(
    current_user: User = Depends(get_current_active_user)
) -> User:
    """
    Require full admin role only.
    Use for write operations (create/edit students, jobs, etc).
    """
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Full admin access required",
        )
    return current_user


async def get_department_admin(
    current_user: User = Depends(get_current_active_user)
) -> User:
    """
    Require department admin role.
    Returns user with department_branch info for filtering.
    """
    if current_user.role != UserRole.DEPARTMENT_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Department admin access required",
        )
    if not current_user.department_branch:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Department admin has no branch assigned",
        )
    return current_user


async def get_student_user(
    current_user: User = Depends(get_current_active_user)
) -> User:
    """Require student role."""
    if current_user.role != UserRole.STUDENT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student access required",
        )
    return current_user

