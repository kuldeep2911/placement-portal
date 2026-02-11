"""
Skill Model
Predefined skill taxonomy for structured skill selection
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Index, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID

from app.database import Base


class SkillCategory(Base):
    """
    Skill categories for organization.
    
    Examples:
    - Programming Languages
    - Frameworks & Libraries
    - Databases
    - Cloud & DevOps
    - Soft Skills
    """
    __tablename__ = "skill_categories"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(String(500), nullable=True)
    icon = Column(String(50), nullable=True)  # Icon identifier
    sort_order = Column(String(10), default="0")
    created_at = Column(DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f"<SkillCategory(name={self.name})>"


class Skill(Base):
    """
    Predefined skill entries.
    
    Students select from this taxonomy rather than
    entering free-text skills. This ensures consistency
    in matching and analytics.
    """
    __tablename__ = "skills"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(100), nullable=False, index=True)
    category_id = Column(UUID(as_uuid=True), nullable=True)  # Optional category
    category = Column(String(100), nullable=False)  # Category name for denormalization
    
    # Matching metadata
    aliases = Column(String(500), nullable=True)  # Comma-separated aliases for matching
    keywords = Column(String(500), nullable=True)  # Keywords for JD matching
    
    # Display
    icon = Column(String(50), nullable=True)
    color = Column(String(20), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    __table_args__ = (
        Index("ix_skills_category", "category"),
        Index("ix_skills_name_category", "name", "category"),
        UniqueConstraint('name', 'category', name='uq_skill_name_category'),
    )
    
    def __repr__(self):
        return f"<Skill(name={self.name}, category={self.category})>"


# Default skills to seed
DEFAULT_SKILLS = [
    # Programming Languages
    {"name": "Python", "category": "Programming Languages"},
    {"name": "JavaScript", "category": "Programming Languages"},
    {"name": "TypeScript", "category": "Programming Languages"},
    {"name": "Java", "category": "Programming Languages"},
    {"name": "C++", "category": "Programming Languages"},
    {"name": "C", "category": "Programming Languages"},
    {"name": "Go", "category": "Programming Languages"},
    {"name": "Rust", "category": "Programming Languages"},
    {"name": "Ruby", "category": "Programming Languages"},
    {"name": "PHP", "category": "Programming Languages"},
    {"name": "Swift", "category": "Programming Languages"},
    {"name": "Kotlin", "category": "Programming Languages"},
    {"name": "R", "category": "Programming Languages"},
    {"name": "MATLAB", "category": "Programming Languages"},
    
    # Frontend
    {"name": "React", "category": "Frontend Frameworks"},
    {"name": "Next.js", "category": "Frontend Frameworks"},
    {"name": "Vue.js", "category": "Frontend Frameworks"},
    {"name": "Angular", "category": "Frontend Frameworks"},
    {"name": "Svelte", "category": "Frontend Frameworks"},
    {"name": "HTML/CSS", "category": "Frontend Frameworks"},
    {"name": "Tailwind CSS", "category": "Frontend Frameworks"},
    {"name": "Bootstrap", "category": "Frontend Frameworks"},
    
    # Backend
    {"name": "Node.js", "category": "Backend Frameworks"},
    {"name": "Express.js", "category": "Backend Frameworks"},
    {"name": "FastAPI", "category": "Backend Frameworks"},
    {"name": "Django", "category": "Backend Frameworks"},
    {"name": "Flask", "category": "Backend Frameworks"},
    {"name": "Spring Boot", "category": "Backend Frameworks"},
    {"name": "Ruby on Rails", "category": "Backend Frameworks"},
    {"name": "ASP.NET", "category": "Backend Frameworks"},
    
    # Databases
    {"name": "PostgreSQL", "category": "Databases"},
    {"name": "MySQL", "category": "Databases"},
    {"name": "MongoDB", "category": "Databases"},
    {"name": "Redis", "category": "Databases"},
    {"name": "Elasticsearch", "category": "Databases"},
    {"name": "SQLite", "category": "Databases"},
    {"name": "Oracle", "category": "Databases"},
    {"name": "Cassandra", "category": "Databases"},
    
    # Cloud & DevOps
    {"name": "AWS", "category": "Cloud & DevOps"},
    {"name": "Azure", "category": "Cloud & DevOps"},
    {"name": "GCP", "category": "Cloud & DevOps"},
    {"name": "Docker", "category": "Cloud & DevOps"},
    {"name": "Kubernetes", "category": "Cloud & DevOps"},
    {"name": "CI/CD", "category": "Cloud & DevOps"},
    {"name": "Terraform", "category": "Cloud & DevOps"},
    {"name": "Linux", "category": "Cloud & DevOps"},
    {"name": "Nginx", "category": "Cloud & DevOps"},
    
    # Data Science & ML
    {"name": "Machine Learning", "category": "Data Science"},
    {"name": "Deep Learning", "category": "Data Science"},
    {"name": "TensorFlow", "category": "Data Science"},
    {"name": "PyTorch", "category": "Data Science"},
    {"name": "Pandas", "category": "Data Science"},
    {"name": "NumPy", "category": "Data Science"},
    {"name": "Scikit-learn", "category": "Data Science"},
    {"name": "Data Visualization", "category": "Data Science"},
    {"name": "NLP", "category": "Data Science"},
    {"name": "Computer Vision", "category": "Data Science"},
    
    # Mobile
    {"name": "React Native", "category": "Mobile Development"},
    {"name": "Flutter", "category": "Mobile Development"},
    {"name": "iOS Development", "category": "Mobile Development"},
    {"name": "Android Development", "category": "Mobile Development"},
    
    # Tools
    {"name": "Git", "category": "Tools"},
    {"name": "GitHub", "category": "Tools"},
    {"name": "Jira", "category": "Tools"},
    {"name": "Figma", "category": "Tools"},
    {"name": "VS Code", "category": "Tools"},
    {"name": "Postman", "category": "Tools"},
    
    # Soft Skills
    {"name": "Problem Solving", "category": "Soft Skills"},
    {"name": "Communication", "category": "Soft Skills"},
    {"name": "Team Leadership", "category": "Soft Skills"},
    {"name": "Project Management", "category": "Soft Skills"},
    {"name": "Agile/Scrum", "category": "Soft Skills"},
]
