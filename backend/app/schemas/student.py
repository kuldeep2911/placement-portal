"""
Student schemas
Pydantic models for student profile operations with comprehensive sections
"""
from datetime import datetime, date
from typing import Optional, List, Any
from uuid import UUID
from decimal import Decimal
from pydantic import BaseModel, Field


# ============== Item Schemas for JSONB Arrays ==============

class SkillItem(BaseModel):
    """Schema for a technical skill entry."""
    id: Optional[str] = None
    name: str
    proficiency: str = "Beginner"  # Beginner, Intermediate, Advanced, Expert
    certificate_url: Optional[str] = None
    certificate_issuer: Optional[str] = None


class LanguageItem(BaseModel):
    """Schema for a language proficiency entry."""
    name: str
    proficiency: str = "Basic"  # Basic, Conversational, Fluent, Native


class Education10th(BaseModel):
    """Schema for 10th education details."""
    percentage: Optional[float] = None
    board: Optional[str] = None  # CBSE, ICSE, State Board
    year: Optional[int] = None
    school: Optional[str] = None
    marksheet_url: Optional[str] = None


class Education12th(BaseModel):
    """Schema for 12th education details."""
    percentage: Optional[float] = None
    board: Optional[str] = None
    year: Optional[int] = None
    school: Optional[str] = None
    stream: Optional[str] = None  # Science, Commerce, Arts
    marksheet_url: Optional[str] = None


class SemesterGrade(BaseModel):
    """Schema for a semester grade entry."""
    gpa: float = Field(..., ge=0, le=10)
    credits: Optional[int] = None


class ProjectItem(BaseModel):
    """Schema for a project entry."""
    id: Optional[str] = None
    title: str
    domain: Optional[str] = None  # Web Dev, ML, Mobile, etc.
    description: Optional[str] = None
    tech_stack: List[str] = []
    github_url: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    screenshots: List[str] = []  # URLs to screenshot images


class InternshipItem(BaseModel):
    """Schema for an internship/work experience entry."""
    id: Optional[str] = None
    company: str
    role: str
    location: Optional[str] = None
    start_date: str
    end_date: Optional[str] = None
    is_current: bool = False
    stipend: Optional[str] = None
    description: Optional[str] = None
    learnings: Optional[str] = None
    skills_used: List[str] = []
    skills_gained: List[str] = []
    certificate_url: Optional[str] = None


class AwardItem(BaseModel):
    """Schema for an award/recognition entry."""
    id: Optional[str] = None
    title: str
    issuer: Optional[str] = None
    date: Optional[str] = None
    description: Optional[str] = None
    proof_url: Optional[str] = None


class CertificationItem(BaseModel):
    """Schema for a certification entry."""
    id: Optional[str] = None
    name: str
    issuer: str
    issue_date: str
    expiry_date: Optional[str] = None
    credential_url: Optional[str] = None
    credential_id: Optional[str] = None
    certificate_url: Optional[str] = None  # Uploaded certificate file URL


class CompetitionItem(BaseModel):
    """Schema for a competition entry."""
    id: Optional[str] = None
    name: str
    organizer: Optional[str] = None
    date: Optional[str] = None
    rank: Optional[str] = None
    description: Optional[str] = None
    proof_url: Optional[str] = None


class OlympiadItem(BaseModel):
    """Schema for an olympiad/test score entry."""
    id: Optional[str] = None
    name: str  # JEE, GATE, GRE, etc.
    score: Optional[str] = None
    percentile: Optional[str] = None
    date: Optional[str] = None
    proof_url: Optional[str] = None


class PatentItem(BaseModel):
    """Schema for a patent entry."""
    id: Optional[str] = None
    title: str
    status: str = "Application"  # Application, Granted
    application_number: Optional[str] = None
    filing_date: Optional[str] = None
    grant_date: Optional[str] = None
    description: Optional[str] = None
    proof_url: Optional[str] = None


class PublicationItem(BaseModel):
    """Schema for a publication entry."""
    id: Optional[str] = None
    title: str
    journal: Optional[str] = None  # Journal or Conference name
    date: Optional[str] = None
    doi: Optional[str] = None
    co_authors: List[str] = []
    abstract: Optional[str] = None
    proof_url: Optional[str] = None


class ExtraCurricularItem(BaseModel):
    """Schema for extra-curricular activity."""
    id: Optional[str] = None
    activity: str
    organization: Optional[str] = None
    role: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    description: Optional[str] = None
    proof_url: Optional[str] = None


# ============== Update Schemas (for individual section saves) ==============

class BasicDetailsUpdate(BaseModel):
    """Update basic personal details."""
    date_of_birth: Optional[str] = None  # ISO format date string
    gender: Optional[str] = None
    phone: Optional[str] = None
    personal_email: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    batch: Optional[str] = None  # e.g., "2021-2025"


class AcademicDetailsUpdate(BaseModel):
    """Update academic details (education, semester grades)."""
    education_10th: Optional[Education10th] = None
    education_12th: Optional[Education12th] = None
    semester_grades: Optional[dict] = None  # {"sem1": {"gpa": 8.5}, ...}


class InternshipsUpdate(BaseModel):
    """Update internships list."""
    internships: List[InternshipItem]


class SkillsUpdate(BaseModel):
    """Update skills list."""
    skills: List[SkillItem]


class LanguagesUpdate(BaseModel):
    """Update languages list."""
    languages: List[LanguageItem]


class ProjectsUpdate(BaseModel):
    """Update projects list."""
    projects: List[ProjectItem]


class AwardsUpdate(BaseModel):
    """Update awards list."""
    awards: List[AwardItem]


class CertificationsUpdate(BaseModel):
    """Update certifications list."""
    certifications: List[CertificationItem]


class CompetitionsUpdate(BaseModel):
    """Update competitions list."""
    competitions: List[CompetitionItem]


class OlympiadsUpdate(BaseModel):
    """Update olympiads/tests list."""
    olympiads: List[OlympiadItem]


class PatentsUpdate(BaseModel):
    """Update patents list."""
    patents: List[PatentItem]


class PublicationsUpdate(BaseModel):
    """Update publications list."""
    publications: List[PublicationItem]


class ExtraCurricularUpdate(BaseModel):
    """Update extra-curricular list."""
    extra_curricular: List[ExtraCurricularItem]


# ============== Response Schemas ==============

class StudentResponse(BaseModel):
    """Full student profile response."""
    id: UUID
    user_id: UUID
    registration_number: str
    name: str
    course: str
    branch: str
    year: int
    batch: Optional[str] = None
    email: Optional[str] = None
    
    # Personal details
    date_of_birth: Optional[datetime] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    personal_email: Optional[str] = None
    
    # Academic (from admin)
    cgpa: Optional[Decimal] = None
    active_backlogs: int = 0
    
    # Education details
    education_10th: Optional[dict] = {}
    education_12th: Optional[dict] = {}
    semester_grades: Optional[dict] = {}
    
    # Profile sections
    skills: Optional[List[Any]] = []
    languages: Optional[List[Any]] = []
    projects: Optional[List[Any]] = []
    internships: Optional[List[Any]] = []
    awards: Optional[List[Any]] = []
    certifications: Optional[List[Any]] = []
    competitions: Optional[List[Any]] = []
    olympiads: Optional[List[Any]] = []
    patents: Optional[List[Any]] = []
    publications: Optional[List[Any]] = []
    extra_curricular: Optional[List[Any]] = []
    
    # Links
    profile_photo_url: Optional[str] = None
    resume_url: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    
    # Scores
    trust_score: Decimal = Decimal("50.00")
    profile_completion: int = 0
    is_profile_frozen: Optional[bool] = False
    
    # Timestamps
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class StudentCreate(BaseModel):
    """Schema for creating a student (from bulk upload)."""
    registration_number: str
    name: str
    course: str
    branch: str
    year: int
    email: str
    batch: Optional[str] = None


class StudentBulkUpload(BaseModel):
    """Schema for bulk student upload."""
    students: List[StudentCreate]


class StudentListResponse(BaseModel):
    """Student list item for admin views."""
    id: UUID
    registration_number: str
    name: str
    email: str
    course: str
    branch: str
    year: int
    cgpa: Optional[Decimal] = None
    profile_completion: int = 0
    trust_score: Decimal = Decimal("50.00")
    is_active: bool = False
    created_at: datetime
    
    class Config:
        from_attributes = True


class ProfileCompletionResponse(BaseModel):
    """Schema for profile completion status."""
    overall: int
    sections: dict
    missing_fields: List[str]
    suggestions: List[str]


# Legacy compatibility - keep old names as aliases
StudentProfileUpdate = BasicDetailsUpdate
StudentAcademicUpdate = AcademicDetailsUpdate
StudentSkillsUpdate = SkillsUpdate
StudentProjectsUpdate = ProjectsUpdate
StudentInternshipsUpdate = InternshipsUpdate
StudentCertificationsUpdate = CertificationsUpdate
StudentExtraCurricularUpdate = ExtraCurricularUpdate
