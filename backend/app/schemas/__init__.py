"""Pydantic schemas for API validation"""
from app.schemas.user import (
    UserCreate,
    UserResponse,
    UserLogin,
    TokenResponse,
    ActivationRequest,
)
from app.schemas.student import (
    StudentCreate,
    StudentResponse,
    StudentProfileUpdate,
    StudentAcademicUpdate,
    StudentSkillsUpdate,
    StudentProjectsUpdate,
    StudentInternshipsUpdate,
    StudentCertificationsUpdate,
)
from app.schemas.job import (
    JobCreate,
    JobUpdate,
    JobResponse,
    JobListResponse,
)
from app.schemas.enrollment import (
    EnrollmentCreate,
    EnrollmentResponse,
    EnrollmentRankingResponse,
)
