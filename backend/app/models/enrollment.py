"""
Enrollment Model
Student job applications with ranking scores
"""
import uuid
from datetime import datetime
from enum import Enum as PyEnum
from sqlalchemy import Column, String, Integer, Boolean, DateTime, Numeric, ForeignKey, Text, Enum, Index, CheckConstraint
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.database import Base


class EnrollmentStatus(str, PyEnum):
    """Enrollment/application status."""
    ENROLLED = "enrolled"  # Applied to job
    SHORTLISTED = "shortlisted"  # Selected for next round
    SELECTED = "selected"  # Final selection
    REJECTED = "rejected"  # Not selected
    WITHDRAWN = "withdrawn"  # Student withdrew


class Enrollment(Base):
    """
    Student enrollment/application to a job.
    
    Stores:
    - Profile snapshot at enrollment time
    - Calculated ranking scores
    - Detailed score breakdown for explainability
    - Custom field responses
    """
    __tablename__ = "enrollments"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id = Column(UUID(as_uuid=True), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(UUID(as_uuid=True), ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    
    # Status
    status = Column(Enum(EnrollmentStatus), default=EnrollmentStatus.ENROLLED)
    
    # Frozen profile snapshot (captured at enrollment or deadline)
    profile_snapshot = Column(JSONB, nullable=True)
    # Complete student profile at freeze time for fair ranking
    
    # Custom field responses
    custom_responses = Column(JSONB, default=dict)
    # Format: {"field_id": "response_value", ...}
    
    # Calculated scores (0-100 scale)
    total_score = Column(Numeric(5, 2), default=0.00)
    skill_score = Column(Numeric(5, 2), default=0.00)
    project_score = Column(Numeric(5, 2), default=0.00)
    internship_score = Column(Numeric(5, 2), default=0.00)
    academic_score = Column(Numeric(5, 2), default=0.00)
    trust_score = Column(Numeric(5, 2), default=0.00)
    
    # Detailed score breakdown for explainability
    score_breakdown = Column(JSONB, default=dict)
    # Format: {
    #   "skill_match": {
    #     "matched_skills": ["Python", "React"],
    #     "match_percentage": 85,
    #     "missing_required": ["Docker"],
    #     "points": 25.5
    #   },
    #   "project_relevance": {
    #     "relevant_projects": [{"title": "...", "relevance": 0.8}],
    #     "points": 20
    #   },
    #   ...
    # }
    
    # Ranking
    rank = Column(Integer, nullable=True)  # Calculated rank among enrolled students
    percentile = Column(Numeric(5, 2), nullable=True)  # Percentile ranking
    
    # AI recommendation (optional)
    ai_recommendation = Column(String(50), nullable=True)  # "highly_recommended", "recommended", "neutral"
    ai_notes = Column(Text, nullable=True)  # AI explanation
    
    # Admin notes
    admin_notes = Column(Text, nullable=True)
    
    # Timestamps
    enrolled_at = Column(DateTime, default=datetime.utcnow)
    scores_calculated_at = Column(DateTime, nullable=True)
    shortlisted_at = Column(DateTime, nullable=True)
    selected_at = Column(DateTime, nullable=True)
    
    # Relationships
    job = relationship("Job", back_populates="enrollments")
    student = relationship("Student", back_populates="enrollments")
    
    # Composite unique constraint
    __table_args__ = (
        Index("ix_enrollments_job_student", "job_id", "student_id", unique=True),
        Index("ix_enrollments_job_status", "job_id", "status"),
        Index("ix_enrollments_job_rank", "job_id", "rank"),
        Index("ix_enrollments_total_score", "total_score"),
        
        # Constraints
        CheckConstraint('total_score >= 0 AND total_score <= 100', name='check_enrollment_score'),
    )
    
    def __repr__(self):
        return f"<Enrollment(id={self.id}, job_id={self.job_id}, student_id={self.student_id}, rank={self.rank})>"
