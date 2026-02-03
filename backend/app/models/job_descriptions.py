"""
Job Description Model
Stores uploaded Job Descriptions for Skill Gap Analysis
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, Text
from sqlalchemy.dialects.postgresql import UUID, JSONB
from app.database import Base

class JobDescription(Base):
    """
    Model for storing uploaded Job Descriptions.
    Used for analyzing skill gaps against student profiles.
    """
    __tablename__ = "job_descriptions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    
    # Metadata
    title = Column(String(255), nullable=False)
    company = Column(String(255), nullable=False)
    year = Column(Integer, nullable=False)  # Target placement year (e.g., 2024, 2025)
    
    # content
    file_url = Column(String(500), nullable=True)  # Path to stored file
    raw_text = Column(Text, nullable=True)  # Extracted text content
    
    # Analysis
    skills_extracted = Column(JSONB, default=list)
    # Format: [{"name": "Python", "category": "Programming", "frequency": 5, "importance": "High"}]
    
    # Audit
    parsed_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<JobDescription(id={self.id}, title={self.title}, year={self.year})>"
