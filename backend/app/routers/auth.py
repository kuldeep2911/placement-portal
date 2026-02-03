"""Auth Router - Authentication endpoints"""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.user import User
from app.schemas.user import TokenResponse, UserResponse, ActivationRequest
from app.core.security import (
    verify_password, create_access_token, create_refresh_token, hash_password
)
from app.config import settings

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db)
):
    """Authenticate user and return JWT tokens."""
    result = await db.execute(
        select(User).where(User.email == form_data.username.lower())
    )
    user = result.scalar_one_or_none()
    
    if not user or not user.password_hash:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account not activated")
    
    # Update last login
    user.last_login = datetime.utcnow()
    await db.commit()
    
    # Generate tokens
    token_data = {"sub": str(user.id), "email": user.email, "role": user.role.value}
    access_token = create_access_token(token_data)
    refresh_token = create_refresh_token(token_data)
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserResponse.model_validate(user)
    )


@router.get("/verify-token")
async def verify_activation_token(
    token: str,
    db: AsyncSession = Depends(get_db)
):
    """Verify activation token validity."""
    result = await db.execute(
        select(User).where(User.activation_token == token)
    )
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(status_code=400, detail="Invalid activation link")
        
    if user.activation_expires and datetime.utcnow() > user.activation_expires:
        raise HTTPException(status_code=400, detail="Activation link expired")
        
    return {"valid": True, "email": user.email}


@router.post("/activate")
async def activate_account(
    data: ActivationRequest,
    db: AsyncSession = Depends(get_db)
):
    """Activate account with token and set password."""
    # Import AuditLog locally to avoid circular imports
    from app.models.audit_log import AuditLog
    
    result = await db.execute(
        select(User).where(User.activation_token == data.token)
    )
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(status_code=400, detail="Invalid activation token")
    
    if user.activation_expires and datetime.utcnow() > user.activation_expires:
        raise HTTPException(status_code=400, detail="Activation token expired")
    
    # Activate account
    user.password_hash = hash_password(data.password)
    user.is_active = True
    user.is_verified = True
    user.activation_token = None
    user.activation_expires = None
    
    # Create Audit Log
    audit = AuditLog(
        user_id=user.id,
        user_email=user.email,
        action="account.activate",
        entity_type="user",
        entity_id=user.id,
        details={"method": "email_token"}
    )
    db.add(audit)
    
    await db.commit()
    
    return {"message": "Account activated successfully"}


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends()
):
    """Get current user info."""
    return UserResponse.model_validate(current_user)
