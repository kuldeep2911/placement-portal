"""
Audit Log Model
Track all admin actions for security and compliance
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Text, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID, JSONB, INET
from sqlalchemy.orm import relationship

from app.database import Base


class AuditLog(Base):
    """
    Audit log for tracking admin actions.
    
    Records:
    - Who performed the action
    - What action was performed
    - On which entity
    - Request details (IP, user agent)
    """
    __tablename__ = "audit_logs"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    
    # Who
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    user_email = Column(String(255), nullable=True)  # Denormalized for history
    
    # What
    action = Column(String(100), nullable=False, index=True)
    # Examples: "student.create", "job.publish", "enrollment.shortlist", "export.csv"
    
    # On which entity
    entity_type = Column(String(100), nullable=True)  # "student", "job", "enrollment"
    entity_id = Column(UUID(as_uuid=True), nullable=True)
    entity_name = Column(String(255), nullable=True)  # Human-readable identifier
    
    # Details
    details = Column(JSONB, default=dict)
    # Format: {"old_value": {...}, "new_value": {...}, "changed_fields": [...]}
    
    # Request info
    ip_address = Column(String(45), nullable=True)  # IPv6 compatible
    user_agent = Column(Text, nullable=True)
    
    # Status
    status = Column(String(50), default="success")  # success, failed, partial
    error_message = Column(Text, nullable=True)
    
    # Timestamp
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    
    # Relationships
    user = relationship("User", back_populates="audit_logs")
    
    # Indexes for efficient querying
    __table_args__ = (
        Index("ix_audit_entity", "entity_type", "entity_id"),
        Index("ix_audit_user_action", "user_id", "action"),
        Index("ix_audit_created_at_desc", "created_at"),
    )
    
    def __repr__(self):
        return f"<AuditLog(id={self.id}, action={self.action}, user={self.user_email})>"
