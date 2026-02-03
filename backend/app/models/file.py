"""
File Storage Model
Stores binary file data in the database
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, LargeBinary, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


class StoredFile(Base):
    """
    Model for storing files in the database.
    Replaces local filesystem storage.
    """
    __tablename__ = "stored_files"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    
    filename = Column(String(255), nullable=False)
    content_type = Column(String(100), nullable=False)
    data = Column(LargeBinary, nullable=False)  # Binary content (BYTEA in Postgres)
    size_bytes = Column(Integer, nullable=False)
    
    # Ownership (Optional linkage)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<StoredFile(id={self.id}, filename={self.filename})>"
