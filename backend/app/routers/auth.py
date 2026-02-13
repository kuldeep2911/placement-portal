import logging
import traceback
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

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.get("/debug/db")
async def debug_db(db: AsyncSession = Depends(get_db)):
    """Test Database Connection."""
    try:
        print("DEBUG: Testing Database Connection...", flush=True)
        # Simple query
        result = await db.execute(select(1))
        val = result.scalar()
        print(f"DEBUG: Database OK. Result: {val}", flush=True)
        return {"status": "ok", "db_response": val}
    except Exception as e:
        print(f"CRITICAL: Database Connection Failed: {e}", flush=True)
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/debug/bcrypt")
async def debug_bcrypt():
    """Test Bcrypt Hashing (CPU Bound)."""
    try:
        print("DEBUG: Testing Bcrypt Hashing...", flush=True)
        from passlib.context import CryptContext
        pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
        
        test_pass = "testpassword123"
        print("DEBUG: Hashing...", flush=True)
        hashed = pwd_context.hash(test_pass)
        print(f"DEBUG: Hashed: {hashed[:10]}...", flush=True)
        
        print("DEBUG: Verifying...", flush=True)
        valid = pwd_context.verify(test_pass, hashed)
        print(f"DEBUG: Verified: {valid}", flush=True)
        
        return {"status": "ok", "valid": valid}
    except Exception as e:
        print(f"CRITICAL: Bcrypt Failed: {e}", flush=True)
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Bcrypt Error: {str(e)}")


@router.post("/login", response_model=TokenResponse)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db)
):
    """Authenticate user and return JWT tokens."""
    print(f"DEBUG: Login request received for email: {form_data.username}", flush=True)
    
    try:
        print("DEBUG: Executing DB query...", flush=True)
        result = await db.execute(
            select(User).where(User.email == form_data.username.lower())
        )
        user = result.scalar_one_or_none()
        print(f"DEBUG: DB query complete. User found: {user is not None}", flush=True)
        
        if not user or not user.password_hash:
            print("DEBUG: User not found or no password hash.", flush=True)
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        print(f"DEBUG: Verifying password for user {user.id}...", flush=True)
        # Verify password (CPU intensive - potential crash point if C-extension fails)
        is_valid = verify_password(form_data.password, user.password_hash)
        print(f"DEBUG: Password verification result: {is_valid}", flush=True)
        
        if not is_valid:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        if not user.is_active:
            print("DEBUG: User account is not active.", flush=True)
            raise HTTPException(status_code=403, detail="Account not activated")
        
        # Update last login
        print("DEBUG: Updating last_login...", flush=True)
        user.last_login = datetime.utcnow()
        await db.commit()
        
        # Generate tokens
        print("DEBUG: Generating tokens...", flush=True)
        token_data = {"sub": str(user.id), "email": user.email, "role": user.role.value}
        access_token = create_access_token(token_data)
        refresh_token = create_refresh_token(token_data)
        print("DEBUG: Tokens generated successfully.", flush=True)
        
        return TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            user=UserResponse.model_validate(user)
        )
        
    except HTTPException:
        # Re-raise standard HTTP exceptions so FastAPI handles them (401, 403, etc.)
        raise
    except Exception as e:
        # Catch unexpected errors to prevent 502 Crash
        print(f"CRITICAL ERROR in /login: {str(e)}", flush=True)
        traceback.print_exc()
        raise HTTPException(
            status_code=500, 
            detail=f"Login failed due to server error: {str(e)}"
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
