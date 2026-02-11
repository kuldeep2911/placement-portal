"""
Job Model
Job and Internship postings with dynamic eligibility criteria
"""
import uuid
from datetime import datetime
from enum import Enum as PyEnum
from decimal import Decimal
from sqlalchemy import Column, String, Integer, Boolean, DateTime, Numeric, ForeignKey, Text, Enum, Index, CheckConstraint
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.database import Base


class JobType(str, PyEnum):
    """Type of opportunity."""
    JOB = "job"
    INTERNSHIP = "internship"


class JobStatus(str, PyEnum):
    """Job posting status."""
    DRAFT = "draft"
    ACTIVE = "active"
    CLOSED = "closed"
    ARCHIVED = "archived"


class Job(Base):
    """
    Job/Internship posting model.
    
    Supports:
    - Eligibility criteria (CGPA, branches, backlogs)
    - Required and preferred skills with weights
    - Custom company-specific fields
    - Scoring template configuration
    """
    __tablename__ = "jobs"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    
    # Basic info
    title = Column(String(255), nullable=False)
    company = Column(String(255), nullable=False)  # Index defined in __table_args__
    company_logo_url = Column(String(500), nullable=True)
    type = Column(Enum(JobType), nullable=False, default=JobType.JOB)
    status = Column(Enum(JobStatus), nullable=False, default=JobStatus.DRAFT)
    
    # Description
    description = Column(Text, nullable=True)
    responsibilities = Column(JSONB, default=list)  # ["Responsibility 1", "Responsibility 2"]
    requirements_text = Column(Text, nullable=True)
    
    # Compensation
    salary_min = Column(Numeric(12, 2), nullable=True)
    salary_max = Column(Numeric(12, 2), nullable=True)
    stipend = Column(Numeric(10, 2), nullable=True)  # For internships
    
    # Location
    location = Column(String(255), nullable=True)
    is_remote = Column(Boolean, default=False)
    
    # Eligibility criteria
    min_cgpa = Column(Numeric(4, 2), default=0.00)
    max_backlogs = Column(Integer, default=0)
    eligible_branches = Column(JSONB, default=list)  # ["CSE", "IT", "ECE"]
    eligible_years = Column(JSONB, default=list)  # [3, 4] for 3rd and 4th year
    eligible_courses = Column(JSONB, default=list)  # ["B.Tech", "M.Tech"]
    eligible_batch = Column(String(10), nullable=True)  # "2027" - Passing out year
    
    # Skills
    required_skills = Column(JSONB, default=list)
    # Format: [{"skill_id": "uuid", "name": "Python", "weight": 20, "min_proficiency": "intermediate"}]
    
    preferred_skills = Column(JSONB, default=list)
    # Format: [{"skill_id": "uuid", "name": "Docker", "weight": 10}]
    
    # Scoring weights (must sum to 100)
    skill_weight = Column(Integer, default=30)  # Weight for skill matching
    project_weight = Column(Integer, default=25)  # Weight for project relevance
    internship_weight = Column(Integer, default=20)  # Weight for experience
    academic_weight = Column(Integer, default=15)  # Weight for academic score
    trust_weight = Column(Integer, default=10)  # Weight for trust score
    
    # Custom fields for company-specific requirements
    custom_fields = Column(JSONB, default=list)
    # Format: [{
    #   "field_id": "uuid",
    #   "label": "Why do you want to join Google?",
    #   "type": "textarea",  # text, textarea, select, checkbox, file
    #   "required": true,
    #   "options": []  # For select type
    # }]
    
    # Deadlines
    enrollment_deadline = Column(DateTime, nullable=True)
    interview_date = Column(DateTime, nullable=True)
    
    # Counts (denormalized for performance)
    total_enrolled = Column(Integer, default=0)
    total_shortlisted = Column(Integer, default=0)
    total_selected = Column(Integer, default=0)
    
    # Selection target
    selection_target = Column(Integer, nullable=True)  # Expected number of selections
    
    # Audit
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    published_at = Column(DateTime, nullable=True)
    closed_at = Column(DateTime, nullable=True)
    
    # Relationships
    enrollments = relationship("Enrollment", back_populates="job")
    creator = relationship("User", foreign_keys=[created_by])
    
    # Indexes
    __table_args__ = (
        Index("ix_jobs_status", "status"),
        Index("ix_jobs_type_status", "type", "status"),
        Index("ix_jobs_company", "company"),
        Index("ix_jobs_deadline", "enrollment_deadline"),
        
        # Constraints
        CheckConstraint('salary_min >= 0', name='check_job_salary_min'),
        CheckConstraint('salary_max >= salary_min', name='check_job_salary_validity'),
    )
    
    def __repr__(self):
        return f"<Job(id={self.id}, title={self.title}, company={self.company})>"
    
    def is_enrollment_open(self) -> bool:
        """Check if enrollment is still open."""
        if self.status != JobStatus.ACTIVE:
            return False
        if self.enrollment_deadline and datetime.utcnow() > self.enrollment_deadline:
            return False
        return True
