"""
Upload History Model
Track bulk student upload operations
"""
import uuid
from datetime import datetime
from enum import Enum as PyEnum
from sqlalchemy import Column, String, Integer, DateTime, Text, ForeignKey, Enum, Index
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.database import Base


class UploadStatus(str, PyEnum):
    """Bulk upload status."""
    PROCESSING = "processing"
    COMPLETED = "completed"
    PARTIAL = "partial"  # Some records failed
    FAILED = "failed"


class UploadHistory(Base):
    """
    Track bulk student upload operations.
    
    Records:
    - Upload file details
    - Processing status
    - Success/failure counts
    - Error details
    """
    __tablename__ = "upload_history"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    
    # File info
    filename = Column(String(255), nullable=False)
    file_size = Column(Integer, nullable=True)  # in bytes
    file_type = Column(String(20), nullable=True)  # csv, xlsx
    
    # Processing status
    status = Column(Enum(UploadStatus), default=UploadStatus.PROCESSING)
    
    # Counts
    total_records = Column(Integer, default=0)
    valid_records = Column(Integer, default=0)
    error_records = Column(Integer, default=0)
    processed_records = Column(Integer, default=0)
    
    # Email sending
    emails_sent = Column(Integer, default=0)
    emails_failed = Column(Integer, default=0)
    
    # Error details
    errors = Column(JSONB, default=list)
    # Format: [{"row": 5, "field": "email", "error": "Invalid email format", "value": "..."}]
    
    # Preview data (first few rows for review)
    preview_data = Column(JSONB, default=list)
    
    # Audit
    uploaded_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    
    # Indexes
    __table_args__ = (
        Index("ix_upload_history_status", "status"),
        Index("ix_upload_history_created_at", "created_at"),
    )
    
    def __repr__(self):
        return f"<UploadHistory(id={self.id}, filename={self.filename}, status={self.status})>"
