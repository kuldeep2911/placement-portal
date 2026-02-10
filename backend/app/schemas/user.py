"""
User schemas
Pydantic models for user-related API operations
"""
from datetime import datetime
from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel, EmailStr, Field, field_validator
import re


class UserBase(BaseModel):
    """Base user schema."""
    email: EmailStr


class UserCreate(UserBase):
    """Schema for creating a new user."""
    password: str = Field(..., min_length=8, max_length=128)
    role: str = "student"
    
    @field_validator("password")
    @classmethod
    def validate_password(cls, v):
        """Validate password strength."""
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[a-z]", v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not re.search(r"\d", v):
            raise ValueError("Password must contain at least one digit")
        return v


class UserLogin(BaseModel):
    """Schema for user login."""
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    """Schema for authentication token response."""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: "UserResponse"


class UserResponse(BaseModel):
    """Schema for user response."""
    id: UUID
    email: str
    role: str
    department_branch: Optional[str] = None  # For department admins
    is_active: bool
    created_at: datetime
    last_login: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class ActivationRequest(BaseModel):
    """Schema for account activation."""
    token: str
    password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str
    
    @field_validator("password")
    @classmethod
    def validate_password(cls, v):
        """Validate password strength."""
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[a-z]", v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not re.search(r"\d", v):
            raise ValueError("Password must contain at least one digit")
        return v
    
    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, v, info):
        """Ensure passwords match."""
        if "password" in info.data and v != info.data["password"]:
            raise ValueError("Passwords do not match")
        return v


class PasswordResetRequest(BaseModel):
    """Schema for password reset request."""
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    """Schema for password reset confirmation."""
    token: str
    new_password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str


class RefreshTokenRequest(BaseModel):
    """Schema for token refresh."""
    refresh_token: str


class AdminInviteRequest(BaseModel):
    """Schema for inviting a new admin or department admin."""
    email: EmailStr
    role: str = Field(..., pattern="^(admin|department_admin)$")
    branch: Optional[str] = None  # Required for department_admin
    
    @field_validator("branch")
    @classmethod
    def validate_branch(cls, v, info):
        """Ensure branch is provided for department admins."""
        if info.data.get("role") == "department_admin" and not v:
            raise ValueError("Branch is required for department admin")
        return v


class AdminListResponse(BaseModel):
    """Schema for admin user in list response."""
    id: UUID
    email: str
    role: str
    department_branch: Optional[str] = None
    is_active: bool
    is_verified: bool = False
    created_at: datetime
    last_login: Optional[datetime] = None
    
    class Config:
        from_attributes = True


# Update forward references
TokenResponse.model_rebuild()
