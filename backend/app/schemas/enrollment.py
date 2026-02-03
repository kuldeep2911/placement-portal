"""
Enrollment schemas
Pydantic models for enrollment and ranking operations
"""
from datetime import datetime
from typing import Optional, List, Any
from uuid import UUID
from decimal import Decimal
from pydantic import BaseModel


class CustomFieldResponse(BaseModel):
    """Response for a custom field."""
    field_id: UUID
    response: Any  # Can be string, list, etc.


class EnrollmentCreate(BaseModel):
    """Schema for enrolling in a job."""
    job_id: UUID
    custom_responses: dict = {}  # {"field_id": "response"}


class EnrollmentResponse(BaseModel):
    """Enrollment response."""
    id: UUID
    job_id: UUID
    student_id: UUID
    status: str
    
    # Scores
    total_score: Decimal = Decimal("0.00")
    skill_score: Decimal = Decimal("0.00")
    project_score: Decimal = Decimal("0.00")
    internship_score: Decimal = Decimal("0.00")
    academic_score: Decimal = Decimal("0.00")
    trust_score: Decimal = Decimal("0.00")
    
    rank: Optional[int] = None
    percentile: Optional[Decimal] = None
    
    enrolled_at: datetime
    shortlisted_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class ScoreBreakdownItem(BaseModel):
    """Individual score component breakdown."""
    category: str
    score: Decimal
    max_score: Decimal
    percentage: Decimal
    details: dict = {}


class EnrollmentRankingResponse(BaseModel):
    """Ranking response with full details."""
    id: UUID
    rank: int
    
    # Student info
    student_id: UUID
    student_name: str
    registration_number: str
    branch: str
    year: int
    
    # Scores
    total_score: Decimal
    skill_score: Decimal
    skill_match_percentage: Decimal
    project_score: Decimal
    project_relevance: str  # "ML DEPLOYMENT", "REACT NATIVE", etc.
    internship_score: Decimal
    academic_score: Decimal
    trust_score: Decimal
    trust_level: str  # "High", "Medium", "Low"
    
    # AI recommendation
    ai_recommendation: Optional[str] = None
    ai_notes: Optional[str] = None
    
    # Score breakdown for explainability
    score_breakdown: dict = {}
    
    # Status
    status: str
    
    class Config:
        from_attributes = True


class RankingListResponse(BaseModel):
    """Paginated ranking list."""
    total: int
    page: int
    page_size: int
    total_pages: int
    items: List[EnrollmentRankingResponse]
    
    # Aggregate stats
    avg_score: Decimal
    top_match_percentage: Decimal
    shortlisted_count: int


class ShortlistRequest(BaseModel):
    """Schema for shortlisting candidates."""
    enrollment_ids: List[UUID]
    notes: Optional[str] = None


class BulkStatusUpdate(BaseModel):
    """Schema for bulk status update."""
    enrollment_ids: List[UUID]
    status: str  # shortlisted, selected, rejected
    notes: Optional[str] = None


class RankingFilterRequest(BaseModel):
    """Schema for filtering rankings."""
    min_score: Optional[Decimal] = None
    max_score: Optional[Decimal] = None
    branches: Optional[List[str]] = None
    years: Optional[List[int]] = None
    min_cgpa: Optional[Decimal] = None
    trust_level: Optional[str] = None  # high, medium, low
    status: Optional[str] = None
    search: Optional[str] = None  # Search by name or reg number
