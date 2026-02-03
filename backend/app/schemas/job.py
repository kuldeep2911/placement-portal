"""
Job schemas
Pydantic models for job/internship operations
"""
from datetime import datetime
from typing import Optional, List
from uuid import UUID
from decimal import Decimal
from pydantic import BaseModel, Field


class SkillRequirement(BaseModel):
    """Schema for a required/preferred skill."""
    skill_id: Optional[UUID] = None
    name: str
    weight: int = Field(default=10, ge=0, le=100)
    min_proficiency: str = "beginner"  # beginner, intermediate, advanced, expert


class CustomField(BaseModel):
    """Schema for a custom field."""
    field_id: Optional[UUID] = None
    label: str
    type: str = "text"  # text, textarea, select, checkbox, file
    required: bool = False
    options: List[str] = []  # For select type
    placeholder: Optional[str] = None


class JobBase(BaseModel):
    """Base job schema."""
    title: str
    company: str
    type: str = "job"  # job, internship
    description: Optional[str] = None
    responsibilities: List[str] = []
    requirements_text: Optional[str] = None
    
    # Compensation
    salary_min: Optional[Decimal] = None
    salary_max: Optional[Decimal] = None
    stipend: Optional[Decimal] = None
    
    # Location
    location: Optional[str] = None
    is_remote: bool = False


class JobCreate(JobBase):
    """Schema for creating a job."""
    # Eligibility
    min_cgpa: Decimal = Field(default=Decimal("0.00"), ge=0, le=10)
    max_backlogs: int = Field(default=0, ge=0)
    eligible_branches: List[str] = []
    eligible_years: List[int] = []
    eligible_courses: List[str] = []
    
    # Skills
    required_skills: List[SkillRequirement] = []
    preferred_skills: List[SkillRequirement] = []
    
    # Scoring weights (must sum to 100)
    skill_weight: int = Field(default=30, ge=0, le=100)
    project_weight: int = Field(default=25, ge=0, le=100)
    internship_weight: int = Field(default=20, ge=0, le=100)
    academic_weight: int = Field(default=15, ge=0, le=100)
    trust_weight: int = Field(default=10, ge=0, le=100)
    
    # Custom fields
    custom_fields: List[CustomField] = []
    
    # Deadlines
    enrollment_deadline: Optional[datetime] = None
    interview_date: Optional[datetime] = None
    selection_target: Optional[int] = None


class JobUpdate(BaseModel):
    """Schema for updating a job."""
    title: Optional[str] = None
    company: Optional[str] = None
    description: Optional[str] = None
    responsibilities: Optional[List[str]] = None
    requirements_text: Optional[str] = None
    
    salary_min: Optional[Decimal] = None
    salary_max: Optional[Decimal] = None
    stipend: Optional[Decimal] = None
    location: Optional[str] = None
    is_remote: Optional[bool] = None
    
    min_cgpa: Optional[Decimal] = None
    max_backlogs: Optional[int] = None
    eligible_branches: Optional[List[str]] = None
    eligible_years: Optional[List[int]] = None
    eligible_courses: Optional[List[str]] = None
    
    required_skills: Optional[List[SkillRequirement]] = None
    preferred_skills: Optional[List[SkillRequirement]] = None
    
    skill_weight: Optional[int] = None
    project_weight: Optional[int] = None
    internship_weight: Optional[int] = None
    academic_weight: Optional[int] = None
    trust_weight: Optional[int] = None
    
    custom_fields: Optional[List[CustomField]] = None
    
    enrollment_deadline: Optional[datetime] = None
    interview_date: Optional[datetime] = None
    selection_target: Optional[int] = None


class JobResponse(BaseModel):
    """Full job response."""
    id: UUID
    title: str
    company: str
    company_logo_url: Optional[str] = None
    type: str
    status: str
    description: Optional[str] = None
    responsibilities: List[str] = []
    requirements_text: Optional[str] = None
    
    salary_min: Optional[Decimal] = None
    salary_max: Optional[Decimal] = None
    stipend: Optional[Decimal] = None
    location: Optional[str] = None
    is_remote: bool = False
    
    min_cgpa: Decimal = Decimal("0.00")
    max_backlogs: int = 0
    eligible_branches: List[str] = []
    eligible_years: List[int] = []
    eligible_courses: List[str] = []
    
    required_skills: List[SkillRequirement] = []
    preferred_skills: List[SkillRequirement] = []
    
    skill_weight: int = 30
    project_weight: int = 25
    internship_weight: int = 20
    academic_weight: int = 15
    trust_weight: int = 10
    
    custom_fields: List[CustomField] = []
    
    enrollment_deadline: Optional[datetime] = None
    interview_date: Optional[datetime] = None
    selection_target: Optional[int] = None
    
    total_enrolled: int = 0
    total_shortlisted: int = 0
    total_selected: int = 0
    
    created_at: datetime
    published_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class JobListResponse(BaseModel):
    """Job list item."""
    id: UUID
    title: str
    company: str
    company_logo_url: Optional[str] = None
    type: str
    status: str
    location: Optional[str] = None
    is_remote: bool = False
    
    min_cgpa: Decimal = Decimal("0.00")
    eligible_branches: List[str] = []
    
    total_enrolled: int = 0
    total_shortlisted: int = 0
    
    enrollment_deadline: Optional[datetime] = None
    created_at: datetime
    
    class Config:
        from_attributes = True


class JobPublishRequest(BaseModel):
    """Schema for publishing a job."""
    send_notifications: bool = True


class JobStatsResponse(BaseModel):
    """Job statistics."""
    total_enrolled: int
    total_shortlisted: int
    total_selected: int
    total_rejected: int
    avg_score: Decimal
    top_match_percentage: Decimal
    enrollment_by_branch: dict
    score_distribution: dict
