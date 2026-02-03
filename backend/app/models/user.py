"""
User Model
Handles authentication and role-based access control
"""
import uuid
from datetime import datetime
from enum import Enum as PyEnum
from sqlalchemy import Column, String, Boolean, DateTime, Enum, Index
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


class UserRole(str, PyEnum):
    """User role enumeration."""
    SUPER_ADMIN = "super_admin"
    PLACEMENT_ADMIN = "placement_admin"
    STUDENT = "student"


class User(Base):
    """
    User model for authentication and authorization.
    
    Supports three roles:
    - Super Admin: Full system access (Placement Head)
    - Placement Admin: Manage jobs, students, rankings
    - Student: Profile management, job applications
    """
    __tablename__ = "users"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=True)  # Null until activation
    role = Column(Enum(UserRole), nullable=False, default=UserRole.STUDENT)
    
    # Account status
    is_active = Column(Boolean, default=False)  # Activated after email verification
    is_verified = Column(Boolean, default=False)
    
    # Activation
    activation_token = Column(String(255), nullable=True, index=True)
    activation_expires = Column(DateTime, nullable=True)
    
    # Password reset
    reset_token = Column(String(255), nullable=True)
    reset_expires = Column(DateTime, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_login = Column(DateTime, nullable=True)
    
    # Relationships
    student = relationship("Student", back_populates="user", uselist=False)
    audit_logs = relationship("AuditLog", back_populates="user")
    
    # Indexes for performance
    __table_args__ = (
        Index("ix_users_role_active", "role", "is_active"),
    )
    
    def __repr__(self):
        return f"<User(id={self.id}, email={self.email}, role={self.role})>"
