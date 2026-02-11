"""
Student Explorer Service - Groq LLM Query Parser
Converts natural language queries into structured SQL filters using Groq's Llama 3.3.
"""
import json
import logging
from typing import Dict, Any, Optional, List
from decimal import Decimal

from groq import AsyncGroq
from sqlalchemy import select, func, and_, or_, text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.dialects.postgresql import JSONB
from pydantic import BaseModel

from app.config import settings
from app.models.student import Student

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# Neural Bridge System Prompt
# ─────────────────────────────────────────────────────────────────────────────
SYSTEM_PROMPT = """You are the Query Parser for a College Internship Portal. Your job is to convert natural language into a JSON filter object.

The database table is 'students' with these fields:
- name: Student's full name
- branch: Department (CSE, ECE, AI&ML, ME, CE, EE, IT, etc.)
- course: Degree type (B.Tech, M.Tech, MBA, etc.)
- year: Current year (1, 2, 3, 4)
- cgpa: CGPA score (0.0 to 10.0)
- active_backlogs: Number of active backlogs
- skills: JSONB array of skill objects with "name" field
- projects: JSONB array of project objects with "title", "domain", "tech_stack"
- internships: JSONB array of internship objects with "company", "role"
- certifications: JSONB array with "name", "issuer"
- education_12th: JSONB with "percentage" field
- competitions: JSONB array (hackathons, etc.)
- patents: JSONB array
- publications: JSONB array

MAPPING RULES:
- "AI", "Artificial Intelligence", "ML", "Machine Learning" -> branch: "AI&ML"
- "computer science", "CS", "coding", "software" -> branch: "CSE"
- "electronics", "ECE" -> branch: "ECE"
- "mechanical", "mech" -> branch: "ME"
- "civil" -> branch: "CE"
- "electrical" -> branch: "EE"
- "IT", "information technology" -> branch: "IT"
- "B.Tech", "btech", "bachelor" -> course: "B.Tech"
- "M.Tech", "mtech", "master", "masters" -> course: "M.Tech"
- "MBA" -> course: "MBA"
- "top students", "smart students", "high cgpa", "toppers" -> min_cgpa: 9.0
- "good students" -> min_cgpa: 8.0
- "AWS", "cloud", "amazon" -> skills_contains: "AWS" or certification_contains: "AWS"
- "python", "java", "react", "node", etc. -> skills_contains: [skill names]
- "experienced", "has internship", "worked" -> has_internship: true
- "projects", "built projects" -> has_projects: true
- "first year", "1st year" -> year: 1
- "second year", "2nd year" -> year: 2
- "third year", "3rd year" -> year: 3
- "final year", "4th year", "fourth year" -> year: 4
- "above X cgpa", "cgpa > X", "more than X cgpa" -> min_cgpa: X
- "below X cgpa", "cgpa < X", "less than X cgpa" -> max_cgpa: X
- "12th above X%", "12th percentage > X" -> min_12th_percent: X

**DEEP SEARCH RULES (Extract specific keywords):**
- "React project", "Project using Go" -> project_keywords: ["React", "Go"]
- "Internship at Google", "Microsoft intern" -> internship_keywords: ["Google", "Microsoft"]
- "Won hackathon", "SIH winner" -> competition_keywords: ["hackathon", "SIH"]
- "Published paper on AI" -> publication_keywords: ["AI"]

OUTPUT SCHEMA (return ONLY this JSON, nothing else):
{
  "name": string or null,
  "branch": string or null,
  "course": string or null,
  "min_cgpa": float or null,
  "max_cgpa": float or null,
  "year": int or null,
  "skills_contains": string[] or null,
  "certification_contains": string or null,
  "has_internship": bool or null,
  "has_projects": bool or null,
  "min_12th_percent": float or null,
  "active_backlogs_gt": int or null,
  "project_keywords": string[] or null,
  "internship_keywords": string[] or null,
  "competition_keywords": string[] or null,
  "olympiad_keywords": string[] or null,
  "patent_keywords": string[] or null,
  "publication_keywords": string[] or null
}

CONSTRAINTS:
1. ONLY return valid JSON. No conversational text, no explanations.
2. If a value is not mentioned in the query, set it to null.
3. Be case-insensitive in matching.
4. Extract ALL relevant filters from the query.
5. For skill searches, extract the exact skill names mentioned.
"""


# ─────────────────────────────────────────────────────────────────────────────
# Filter Model
# ─────────────────────────────────────────────────────────────────────────────
class SearchFilters(BaseModel):
    name: Optional[str] = None
    branch: Optional[str] = None
    course: Optional[str] = None
    min_cgpa: Optional[float] = None
    max_cgpa: Optional[float] = None
    year: Optional[int] = None
    skills_contains: Optional[List[str]] = None
    certification_contains: Optional[str] = None
    has_internship: Optional[bool] = None
    has_projects: Optional[bool] = None
    min_12th_percent: Optional[float] = None
    active_backlogs_gt: Optional[int] = None
    
    # New Granular Filters
    project_keywords: Optional[List[str]] = None
    internship_keywords: Optional[List[str]] = None
    competition_keywords: Optional[List[str]] = None
    olympiad_keywords: Optional[List[str]] = None
    patent_keywords: Optional[List[str]] = None
    publication_keywords: Optional[List[str]] = None


# ─────────────────────────────────────────────────────────────────────────────
# Service Class
# ─────────────────────────────────────────────────────────────────────────────
class StudentExplorerService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.groq_client = AsyncGroq(api_key=settings.GROQ_API_KEY)
    
    async def search_students(
        self, 
        query: str, 
        page: int = 1, 
        page_size: int = 20,
        branch_filter: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Main search method: Parse query with Groq, apply SQL filters.
        branch_filter: If provided, only returns students from this branch (for department admins)
        """
        try:
            # Step 1: Parse query with Groq LLM
            filters = await self._ai_parse_query(query)
            logger.info(f"Parsed filters: {filters.model_dump(exclude_none=True)}")
            
            # Step 2: Build SQLAlchemy query
            stmt = select(Student)
            conditions = []
            
            # Apply branch filter for department admins (overrides any branch in query)
            if branch_filter:
                conditions.append(Student.branch == branch_filter)
            elif filters.branch:
                conditions.append(Student.branch.ilike(f"%{filters.branch}%"))
            
            # Basic field filtering
            if filters.name:
                conditions.append(Student.name.ilike(f"%{filters.name}%"))
            
            if filters.course:
                conditions.append(Student.course.ilike(f"%{filters.course}%"))
            
            if filters.year:
                conditions.append(Student.year == filters.year)
            
            if filters.min_cgpa is not None:
                conditions.append(Student.cgpa >= filters.min_cgpa)
            
            if filters.max_cgpa is not None:
                conditions.append(Student.cgpa <= filters.max_cgpa)
            
            if filters.active_backlogs_gt is not None:
                conditions.append(Student.active_backlogs > filters.active_backlogs_gt)
            
            # JSONB array searches using PostgreSQL operators
            if filters.skills_contains:
                # Search for any matching skill in the JSONB array
                skill_conditions = []
                for skill in filters.skills_contains:
                    # Use PostgreSQL JSONB containment or text search
                    skill_conditions.append(
                        text(f"EXISTS (SELECT 1 FROM jsonb_array_elements(skills) AS s WHERE LOWER(s->>'name') LIKE LOWER('%{skill}%'))")
                    )
                if skill_conditions:
                    conditions.append(or_(*skill_conditions))
            
            if filters.certification_contains:
                # Search certifications JSONB array
                conditions.append(
                    text(f"EXISTS (SELECT 1 FROM jsonb_array_elements(certifications) AS c WHERE LOWER(c->>'name') LIKE LOWER('%{filters.certification_contains}%'))")
                )
            
            if filters.has_internship:
                # Check if internships array has at least one element
                conditions.append(text("jsonb_array_length(COALESCE(internships, '[]'::jsonb)) > 0"))
            
            if filters.has_projects:
                # Check if projects array has at least one element
                conditions.append(text("jsonb_array_length(COALESCE(projects, '[]'::jsonb)) > 0"))
            
            if filters.min_12th_percent is not None:
                # Search in education_12th JSONB
                conditions.append(
                    text(f"(education_12th->>'percentage')::float >= {filters.min_12th_percent}")
                )
            
            # --- New Granular Filters ---
            
            if filters.project_keywords:
                for keyword in filters.project_keywords:
                    # Search entire project object as text for maximum flexibility (title, tech_stack, etc.)
                    conditions.append(
                        text(f"EXISTS (SELECT 1 FROM jsonb_array_elements(projects) AS p WHERE LOWER(p::text) LIKE LOWER('%{keyword}%'))")
                    )

            if filters.internship_keywords:
                for keyword in filters.internship_keywords:
                    conditions.append(
                        text(f"EXISTS (SELECT 1 FROM jsonb_array_elements(internships) AS i WHERE LOWER(i::text) LIKE LOWER('%{keyword}%'))")
                    )

            if filters.competition_keywords:
                for keyword in filters.competition_keywords:
                    conditions.append(
                        text(f"EXISTS (SELECT 1 FROM jsonb_array_elements(competitions) AS c WHERE LOWER(c::text) LIKE LOWER('%{keyword}%'))")
                    )
            
            if filters.olympiad_keywords:
                for keyword in filters.olympiad_keywords:
                    conditions.append(
                        text(f"EXISTS (SELECT 1 FROM jsonb_array_elements(olympiads) AS o WHERE LOWER(o::text) LIKE LOWER('%{keyword}%'))")
                    )

            if filters.patent_keywords:
                for keyword in filters.patent_keywords:
                   conditions.append(
                        text(f"EXISTS (SELECT 1 FROM jsonb_array_elements(patents) AS pt WHERE LOWER(pt::text) LIKE LOWER('%{keyword}%'))")
                    )

            if filters.publication_keywords:
                 for keyword in filters.publication_keywords:
                   conditions.append(
                        text(f"EXISTS (SELECT 1 FROM jsonb_array_elements(publications) AS pub WHERE LOWER(pub::text) LIKE LOWER('%{keyword}%'))")
                    )
            
            # Apply all conditions
            if conditions:
                stmt = stmt.where(and_(*conditions))
            
            # Order by CGPA descending (best students first)
            stmt = stmt.order_by(Student.cgpa.desc().nullslast())
            
            # Step 3: Get total count
            count_stmt = select(func.count()).select_from(stmt.subquery())
            count_result = await self.db.execute(count_stmt)
            total_count = count_result.scalar() or 0
            
            # Step 4: Apply pagination
            offset = (page - 1) * page_size
            stmt = stmt.offset(offset).limit(page_size)
            
            # Step 5: Execute query
            result = await self.db.execute(stmt)
            students = result.scalars().all()
            
            # Step 6: Format results
            from app.services.storage import storage_service
            import asyncio
            
            # Prepare base results
            results = []
            tasks = []
            indices_to_update = []
            
            for i, student in enumerate(students):
                # Init result dict
                student_dict = {
                    "id": str(student.id),
                    "registration_number": student.registration_number,
                    "name": student.name,
                    "branch": student.branch,
                    "course": student.course,
                    "year": student.year,
                    "batch": student.batch,
                    "cgpa": float(student.cgpa) if student.cgpa else None,
                    "email": student.email,
                    "profile_photo_url": student.profile_photo_url,
                    "skills": student.skills or [],
                    "projects": student.projects or [],
                    "internships": student.internships or [],
                    "certifications": student.certifications or [],
                    "relevance": "Match",  # All results match the filters
                    "final_score": float(student.cgpa) if student.cgpa else 0
                }
                results.append(student_dict)
                
                # Check if needs signing
                if student.profile_photo_url and not student.profile_photo_url.startswith("http"):
                    tasks.append(storage_service.get_signed_url(student.profile_photo_url))
                    indices_to_update.append(i)
            
            # Execute parallel signing
            if tasks:
                signed_urls = await asyncio.gather(*tasks)
                for idx, url in zip(indices_to_update, signed_urls):
                    if url:
                        results[idx]["profile_photo_url"] = url
            
            # Calculate total pages
            total_pages = (total_count + page_size - 1) // page_size if total_count > 0 else 1
            
            return {
                "total_count": total_count,
                "total_pages": total_pages,
                "page": page,
                "page_size": page_size,
                "filters_used": filters.model_dump(exclude_none=True),
                "results": results,
                "search_type": "groq_parsed"
            }
            
        except Exception as e:
            logger.error(f"Search error: {str(e)}")
            # Fallback: Return all students ordered by CGPA
            return await self._fallback_search(page, page_size, str(e))
    
    async def _ai_parse_query(self, query: str) -> SearchFilters:
        """
        Use Groq's Llama 3.3 to parse natural language into structured filters.
        """
        try:
            completion = await self.groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": f"Parse this query: {query}"}
                ],
                response_format={"type": "json_object"},
                temperature=0.1  # Low temperature for accuracy
            )
            
            response_text = completion.choices[0].message.content
            logger.info(f"Groq response: {response_text}")
            
            # Parse JSON response
            data = json.loads(response_text)
            return SearchFilters(**data)
            
        except Exception as e:
            logger.error(f"Groq parsing error: {str(e)}")
            # Return empty filters on error
            return SearchFilters()
    
    async def _fallback_search(
        self, 
        page: int, 
        page_size: int, 
        error_msg: str = ""
    ) -> Dict[str, Any]:
        """
        Fallback search: Return all students ordered by CGPA.
        """
        stmt = select(Student).order_by(Student.cgpa.desc().nullslast())
        
        # Get count
        count_result = await self.db.execute(select(func.count()).select_from(Student))
        total_count = count_result.scalar() or 0
        
        # Paginate
        offset = (page - 1) * page_size
        stmt = stmt.offset(offset).limit(page_size)
        
        result = await self.db.execute(stmt)
        students = result.scalars().all()
        
        from app.services.storage import storage_service
        import asyncio
        
        results = []
        tasks = []
        indices_to_update = []
        
        for i, student in enumerate(students):
            student_dict = {
                "id": str(student.id),
                "registration_number": student.registration_number,
                "name": student.name,
                "branch": student.branch,
                "course": student.course,
                "year": student.year,
                "batch": student.batch,
                "cgpa": float(student.cgpa) if student.cgpa else None,
                "email": student.email,
                "profile_photo_url": student.profile_photo_url,
                "relevance": "Fallback",
                "final_score": float(student.cgpa) if student.cgpa else 0
            }
            results.append(student_dict)
            
            if student.profile_photo_url and not student.profile_photo_url.startswith("http"):
                tasks.append(storage_service.get_signed_url(student.profile_photo_url))
                indices_to_update.append(i)
        
        if tasks:
            signed_urls = await asyncio.gather(*tasks)
            for idx, url in zip(indices_to_update, signed_urls):
                if url:
                    results[idx]["profile_photo_url"] = url
        
        # Calculate total pages
        total_pages = (total_count + page_size - 1) // page_size if total_count > 0 else 1
        
        return {
            "total_count": total_count,
            "total_pages": total_pages,
            "page": page,
            "page_size": page_size,
            "filters_used": {},
            "results": results,
            "search_type": "fallback",
            "error": error_msg if error_msg else None
        }
    
    async def get_all_students(
        self, 
        page: int = 1, 
        page_size: int = 20
    ) -> Dict[str, Any]:
        """
        Get all students without any filtering.
        """
        return await self._fallback_search(page, page_size)
    
    async def get_student_profile(self, student_id: str) -> Optional[Dict[str, Any]]:
        """
        Get complete student profile by ID.
        """
        try:
            from uuid import UUID as PyUUID
            student_uuid = PyUUID(student_id)
            
            result = await self.db.execute(
                select(Student).where(Student.id == student_uuid)
            )
            student = result.scalar_one_or_none()
            
            if not student:
                return None
            
            from app.services.storage import storage_service
            
            # Sign URLs
            # Helper to sign URL if needed
            photo_url = student.profile_photo_url
            if photo_url and not photo_url.startswith("http"):
                photo_url = await storage_service.get_signed_url(photo_url)

                
            resume_url = student.resume_url
            if resume_url and not resume_url.startswith("http"):
                resume_url = await storage_service.get_signed_url(resume_url)

            # Sign Education Documents
            edu_10th = dict(student.education_10th or {})
            if edu_10th.get("marksheet_url") and not edu_10th["marksheet_url"].startswith("http"):
                edu_10th["marksheet_url"] = await storage_service.get_signed_url(edu_10th["marksheet_url"])

            edu_12th = dict(student.education_12th or {})
            if edu_12th.get("marksheet_url") and not edu_12th["marksheet_url"].startswith("http"):
                edu_12th["marksheet_url"] = await storage_service.get_signed_url(edu_12th["marksheet_url"])

            # Sign URLs in dynamic lists
            list_fields = [
                "internships", "projects", "certifications", "awards", 
                "publications", "competitions", "olympiads", "patents", "extra_curricular"
            ]
            
            signed_data = {}
            for field in list_fields:
                items = getattr(student, field) or []
                signed_items = []
                for item in items:
                    item_copy = dict(item)
                    # Check for certificate_url
                    if item_copy.get("certificate_url") and not item_copy["certificate_url"].startswith("http"):
                        item_copy["certificate_url"] = await storage_service.get_signed_url(item_copy["certificate_url"])
                    
                    # Check for image_url or document_url (if any)
                    for key in ["image_url", "document_url", "file_url"]:
                         if item_copy.get(key) and not item_copy[key].startswith("http"):
                            item_copy[key] = await storage_service.get_signed_url(item_copy[key])
                            
                    # Check for list of images/screenshots
                    if item_copy.get("images") and isinstance(item_copy["images"], list):
                        signed_images = []
                        for img_path in item_copy["images"]:
                            if img_path and not img_path.startswith("http"):
                                signed_img = await storage_service.get_signed_url(img_path)
                                if signed_img:
                                    signed_images.append(signed_img)
                            else:
                                signed_images.append(img_path)
                        item_copy["images"] = signed_images

                    # Check for screenshots (specifically for projects)
                    if item_copy.get("screenshots") and isinstance(item_copy["screenshots"], list):
                        signed_screenshots = []
                        for img_path in item_copy["screenshots"]:
                            if img_path and not img_path.startswith("http"):
                                signed_img = await storage_service.get_signed_url(img_path)
                                if signed_img:
                                    signed_screenshots.append(signed_img)
                            else:
                                signed_screenshots.append(img_path)
                        item_copy["screenshots"] = signed_screenshots
                        
                    signed_items.append(item_copy)
                signed_data[field] = signed_items

            return {
                "id": str(student.id),
                "registration_number": student.registration_number,
                "name": student.name,
                "email": student.email,
                "phone": student.phone,
                "branch": student.branch,
                "course": student.course,
                "year": student.year,
                "batch": student.batch,
                "cgpa": float(student.cgpa) if student.cgpa else None,
                "active_backlogs": student.active_backlogs,
                "gender": student.gender,
                "date_of_birth": student.date_of_birth.isoformat() if student.date_of_birth else None,
                "profile_photo_url": photo_url,
                "education_10th": edu_10th,
                "education_12th": edu_12th,
                "skills": student.skills or [],
                "languages": student.languages or [],
                "projects": signed_data.get("projects", []),
                "internships": signed_data.get("internships", []),
                "certifications": signed_data.get("certifications", []),
                "awards": signed_data.get("awards", []),
                "competitions": signed_data.get("competitions", []),
                "olympiads": signed_data.get("olympiads", []),
                "patents": signed_data.get("patents", []),
                "publications": signed_data.get("publications", []),
                "extra_curricular": signed_data.get("extra_curricular", []),
                "resume_url": resume_url,
                "github_url": student.github_url,
                "linkedin_url": student.linkedin_url,
                "portfolio_url": student.portfolio_url,
                "profile_completion": student.profile_completion,
                "created_at": student.created_at.isoformat() if student.created_at else None,
                "updated_at": student.updated_at.isoformat() if student.updated_at else None
            }
        except Exception as e:
            logger.error(f"Error fetching student profile: {e}")
            return None


def get_student_explorer_service(db: AsyncSession) -> StudentExplorerService:
    """Factory function to create service instance."""
    return StudentExplorerService(db)
