"""
Embedding Service
Uses sentence-transformers for LOCAL embedding generation (no API key needed).
"""
import time
import hashlib
from typing import Optional, List, Dict, Any
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.student import Student


# ─────────────────────────────────────────────────────────────────────────────
# Sentence Transformers Model (LOCAL - no API key needed)
# ─────────────────────────────────────────────────────────────────────────────
_model = None
EMBEDDING_MODEL = "all-MiniLM-L6-v2"  # 384 dimensions, fast and effective
EMBEDDING_DIM = 384


def get_embedding_model():
    """Get or initialize the sentence-transformers model."""
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        print(f"Loading embedding model: {EMBEDDING_MODEL}...")
        _model = SentenceTransformer(EMBEDDING_MODEL)
        print("Model loaded successfully!")
    return _model


# ─────────────────────────────────────────────────────────────────────────────
# Query Embedding Cache (TTL: 10 minutes)
# ─────────────────────────────────────────────────────────────────────────────
_query_cache: Dict[str, Dict[str, Any]] = {}
CACHE_TTL_SECONDS = 600  # 10 minutes


def _normalize_query(query: str) -> str:
    """Normalize query for cache key."""
    return query.lower().strip()


def _cache_key(query: str) -> str:
    """Generate cache key from normalized query."""
    return hashlib.md5(_normalize_query(query).encode()).hexdigest()


def get_cached_embedding(query: str) -> Optional[List[float]]:
    """Get embedding from cache if not expired."""
    key = _cache_key(query)
    if key in _query_cache:
        entry = _query_cache[key]
        if time.time() - entry["timestamp"] < CACHE_TTL_SECONDS:
            return entry["embedding"]
        else:
            del _query_cache[key]
    return None


def cache_embedding(query: str, embedding: List[float]):
    """Store embedding in cache with timestamp."""
    key = _cache_key(query)
    _query_cache[key] = {
        "embedding": embedding,
        "timestamp": time.time()
    }


# ─────────────────────────────────────────────────────────────────────────────
# Profile Text Generator (FROZEN TEMPLATE - DO NOT MODIFY FORMAT)
# ─────────────────────────────────────────────────────────────────────────────
def generate_profile_text(student: Student) -> str:
    """
    Generate deterministic profile text for embedding.
    
    FROZEN TEMPLATE - DO NOT CHANGE FORMAT
    """
    parts = []
    
    # Basic info
    parts.append(f"{student.name}.")
    parts.append(f"Branch: {student.branch}.")
    parts.append(f"Course: {student.course}.")
    parts.append(f"Year: {student.year}.")
    
    if student.cgpa:
        parts.append(f"CGPA: {float(student.cgpa):.1f}.")
    
    # Skills (name only)
    if student.skills:
        skill_names = []
        for skill in student.skills:
            if isinstance(skill, dict) and "name" in skill:
                skill_names.append(skill["name"])
            elif isinstance(skill, str):
                skill_names.append(skill)
        if skill_names:
            parts.append(f"Skills: {', '.join(skill_names)}.")
    
    # Projects (domain + tech stack)
    if student.projects:
        project_parts = []
        for proj in student.projects:
            if isinstance(proj, dict):
                domain = proj.get("domain", "")
                tech = proj.get("tech_stack", [])
                if isinstance(tech, list):
                    tech_str = ", ".join(tech)
                else:
                    tech_str = str(tech)
                if domain and tech_str:
                    project_parts.append(f"{domain} ({tech_str})")
                elif domain:
                    project_parts.append(domain)
        if project_parts:
            parts.append(f"Projects: {', '.join(project_parts)}.")
    
    # Internships (role + company)
    if student.internships:
        intern_parts = []
        for intern in student.internships:
            if isinstance(intern, dict):
                role = intern.get("role", "")
                company = intern.get("company", "")
                if role and company:
                    intern_parts.append(f"{role} at {company}")
                elif company:
                    intern_parts.append(f"Intern at {company}")
        if intern_parts:
            parts.append(f"Internships: {', '.join(intern_parts)}.")
    
    # 12th percentage
    if student.education_12th and isinstance(student.education_12th, dict):
        percentage = student.education_12th.get("percentage")
        if percentage:
            parts.append(f"12th: {percentage}%.")
    
    return " ".join(parts)


# ─────────────────────────────────────────────────────────────────────────────
# Embedding Generation (LOCAL - no API needed)
# ─────────────────────────────────────────────────────────────────────────────
def generate_embedding(text: str) -> Optional[List[float]]:
    """
    Generate embedding using local sentence-transformers model.
    Returns None if generation fails.
    """
    try:
        model = get_embedding_model()
        embedding = model.encode(text)
        return embedding.tolist()
    except Exception as e:
        print(f"ERROR: Embedding generation failed: {e}")
        return None


def get_query_embedding(query: str) -> Optional[List[float]]:
    """
    Get embedding for search query with caching.
    """
    # Check cache first
    cached = get_cached_embedding(query)
    if cached is not None:
        return cached
    
    # Generate new embedding
    embedding = generate_embedding(query)
    
    # Cache if successful
    if embedding is not None:
        cache_embedding(query, embedding)
    
    return embedding


# ─────────────────────────────────────────────────────────────────────────────
# Database Operations
# ─────────────────────────────────────────────────────────────────────────────
async def update_student_embedding(db: AsyncSession, student: Student) -> bool:
    """
    Generate and store embedding for a student.
    """
    # Generate profile text
    profile_text = generate_profile_text(student)
    
    # Generate embedding
    embedding = generate_embedding(profile_text)
    
    if embedding is None:
        print(f"WARNING: Failed to generate embedding for student {student.id}")
        return False
    
    # Convert to PostgreSQL vector format
    embedding_str = "[" + ",".join(str(x) for x in embedding) + "]"
    
    # Update database
    await db.execute(
        text("""
            UPDATE students 
            SET profile_text = :profile_text,
                profile_embedding = :embedding::vector
            WHERE id = :student_id
        """),
        {
            "profile_text": profile_text,
            "embedding": embedding_str,
            "student_id": str(student.id)
        }
    )
    await db.commit()
    
    return True
