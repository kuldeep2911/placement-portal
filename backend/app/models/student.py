"""
Student Model
Comprehensive student profile with JSONB for flexible data structures
"""
import uuid
from datetime import datetime
from decimal import Decimal
from sqlalchemy import Column, String, Integer, Boolean, DateTime, Numeric, ForeignKey, Text, Index, CheckConstraint
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from app.database import Base


class Student(Base):
    """
    Student profile model.
    
    Uses JSONB for flexible nested data:
    - semester_grades: Per-semester GPA history
    - skills: Skills with proficiency and evidence
    - projects: Project portfolio with tech stacks
    - internships: Work experience history
    - certifications: Credentials with verification links
    - extra_curricular: Activities and achievements
    """
    __tablename__ = "students"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    
    # Core identity (from college upload)
    registration_number = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    course = Column(String(100), nullable=False)  # B.Tech, M.Tech, etc.
    branch = Column(String(100), nullable=False)  # CSE, ECE, etc.
    year = Column(Integer, nullable=False)  # Current year
    batch = Column(String(20), nullable=True)  # 2021-2025
    email = Column(String(255), nullable=True, index=True)  # Denormalized from User for convenience
    
    # Personal details (student-editable)
    date_of_birth = Column(DateTime, nullable=True)
    gender = Column(String(20), nullable=True)  # Male, Female, Other, Prefer not to say
    
    # Contact info
    phone = Column(String(20), nullable=True)
    personal_email = Column(String(255), nullable=True)
    
    # Academic details (admin-provided)
    cgpa = Column(Numeric(4, 2), nullable=True)  # 0.00 to 10.00
    active_backlogs = Column(Integer, default=0)
    
    # Semester-wise grades
    semester_grades = Column(JSONB, default=dict)
    # Format: {"sem1": {"gpa": 8.5, "credits": 20}, "sem2": {"gpa": 9.0, "credits": 22}, ...}
    
    # 10th Education
    education_10th = Column(JSONB, default=dict)
    # Format: {"percentage": 95.5, "board": "CBSE", "year": 2019, "school": "...", "marksheet_url": "..."}
    
    # 12th Education
    education_12th = Column(JSONB, default=dict)
    # Format: {"percentage": 92.0, "board": "CBSE", "year": 2021, "school": "...", "stream": "Science", "marksheet_url": "..."}
    
    # Skills (structured with evidence)
    skills = Column(JSONB, default=list)
    # Format: [{"id": "uuid", "name": "Python", "proficiency": "advanced", "certificate_url": "...", "certificate_issuer": "Coursera"}]
    
    # Languages spoken
    languages = Column(JSONB, default=list)
    # Format: [{"name": "English", "proficiency": "Fluent"}, {"name": "Hindi", "proficiency": "Native"}]
    
    # Projects
    projects = Column(JSONB, default=list)
    # Format: [{
    #   "id": "uuid",
    #   "title": "DFS System",
    #   "domain": "Web Development",
    #   "description": "...",
    #   "tech_stack": ["Python", "FastAPI", "PostgreSQL"],
    #   "github_url": "...",
    #   "start_date": "2023-01",
    #   "end_date": "2023-06",
    #   "screenshots": ["url1", "url2"]
    # }]
    
    # Internships / Work Experience
    internships = Column(JSONB, default=list)
    # Format: [{
    #   "id": "uuid",
    #   "company": "Google",
    #   "role": "SWE Intern",
    #   "location": "Bangalore",
    #   "start_date": "2023-05",
    #   "end_date": "2023-07",
    #   "stipend": "50000",
    #   "description": "...",
    #   "learnings": "...",
    #   "skills_used": ["Python", "ML"],
    #   "skills_gained": ["TensorFlow"],
    #   "certificate_url": "..."
    # }]
    
    # Awards & Recognition
    awards = Column(JSONB, default=list)
    # Format: [{"id": "uuid", "title": "Best Manager", "issuer": "...", "date": "2023-05", "description": "...", "proof_url": "..."}]
    
    # Certifications
    certifications = Column(JSONB, default=list)
    # Format: [{"id": "uuid", "name": "AWS SA", "issuer": "Amazon", "issue_date": "2023-06", "expiry_date": "2026-06", "credential_url": "...", "credential_id": "..."}]
    
    # Competitions
    competitions = Column(JSONB, default=list)
    # Format: [{"id": "uuid", "name": "Hackathon", "organizer": "MLH", "date": "2023-09", "rank": "1st", "description": "...", "proof_url": "..."}]
    
    # Olympiads / Tests
    olympiads = Column(JSONB, default=list)
    # Format: [{"id": "uuid", "name": "JEE Main", "score": "98.5", "percentile": "99.2", "date": "2021-04", "proof_url": "..."}]
    
    # Patents
    patents = Column(JSONB, default=list)
    # Format: [{"id": "uuid", "title": "...", "status": "Application/Granted", "application_number": "...", "filing_date": "...", "grant_date": "...", "description": "..."}]
    
    # Publications
    publications = Column(JSONB, default=list)
    # Format: [{"id": "uuid", "title": "...", "journal": "...", "date": "2023-06", "doi": "...", "co_authors": ["..."], "abstract": "..."}]
    
    # Extra-curricular
    extra_curricular = Column(JSONB, default=list)
    # Format: [{"id": "uuid", "activity": "...", "organization": "...", "role": "...", "start_date": "...", "end_date": "...", "description": "..."}]
    
    # Documents & links
    profile_photo_url = Column(String(500), nullable=True)
    resume_url = Column(String(500), nullable=True)
    resume_uploaded_at = Column(DateTime, nullable=True)
    github_url = Column(String(255), nullable=True)
    linkedin_url = Column(String(255), nullable=True)
    portfolio_url = Column(String(255), nullable=True)
    
    # Trust & credibility scoring
    trust_score = Column(Numeric(5, 2), default=50.00)  # 0-100
    credibility_breakdown = Column(JSONB, default=dict)
    # Format: {
    #   "evidence_score": 80,
    #   "consistency_score": 75,
    #   "verification_score": 60,
    #   "history_score": 70
    # }
    
    # Profile management
    profile_completion = Column(Integer, default=0)  # 0-100
    is_profile_frozen = Column(Boolean, default=False)
    frozen_at = Column(DateTime, nullable=True)
    frozen_snapshot = Column(JSONB, nullable=True)  # Full profile at freeze time
    
    # Semantic search embeddings
    profile_text = Column(Text, nullable=True)  # Generated profile summary for embedding
    profile_embedding = Column(Text, nullable=True)  # Vector(1536) stored as text for compatibility
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="student")
    enrollments = relationship("Enrollment", back_populates="student")
    
    # Indexes for ranking queries and JSONB search
    __table_args__ = (
        Index("ix_students_cgpa", "cgpa"),
        Index("ix_students_branch_year", "branch", "year"),
        Index("ix_students_trust_score", "trust_score"),
        Index("ix_students_profile_completion", "profile_completion"),
        Index("ix_students_skills", "skills", postgresql_using="gin"),
        Index("ix_students_projects", "projects", postgresql_using="gin"),
        Index("ix_students_certifications", "certifications", postgresql_using="gin"),
        Index("ix_students_education_12th", "education_12th", postgresql_using="gin"),
        
        # Data Integrity Constraints
        CheckConstraint('cgpa >= 0 AND cgpa <= 10', name='check_student_cgpa_range'),
        CheckConstraint('trust_score >= 0 AND trust_score <= 100', name='check_student_trust_score'),
        CheckConstraint('profile_completion >= 0 AND profile_completion <= 100', name='check_student_completion'),
    )
    
    def __repr__(self):
        return f"<Student(id={self.id}, reg={self.registration_number}, name={self.name})>"
    
    def calculate_profile_completion(self) -> int:
        """Calculate profile completion percentage based on all sections."""
        fields = [
            # Basic details (20%)
            (self.profile_photo_url is not None, 5),
            (self.date_of_birth is not None and self.gender is not None, 5),
            (self.phone is not None, 5),
            (self.linkedin_url is not None or self.github_url is not None, 5),
            
            # Academic (20%)
            (self.cgpa is not None, 5),
            (bool(self.education_10th), 5),
            (bool(self.education_12th), 5),
            (bool(self.semester_grades), 5),
            
            # Experience & Projects (30%)
            (len(self.internships or []) > 0, 10),
            (len(self.projects or []) > 0, 10),
            (len(self.skills or []) > 0, 10),
            
            # Achievements (20%)
            (len(self.certifications or []) > 0, 5),
            (len(self.awards or []) > 0, 5),
            (len(self.competitions or []) > 0 or len(self.olympiads or []) > 0, 5),
            (len(self.patents or []) > 0 or len(self.publications or []) > 0, 5),
            
            # Resume (10%)
            (self.resume_url is not None, 10),
        ]
        return sum(weight for condition, weight in fields if condition)
