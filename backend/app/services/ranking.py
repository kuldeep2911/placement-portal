"""
Ranking Service
JD-based student ranking engine with explainable scores
"""
import uuid
from decimal import Decimal
from typing import List, Dict, Optional, Tuple
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, update

from app.models.student import Student
from app.models.job import Job
from app.models.enrollment import Enrollment, EnrollmentStatus


class RankingService:
    """
    Student ranking engine.
    
    Calculates scores based on:
    - Skill matching
    - Project relevance
    - Internship experience
    - Academic performance
    - Trust/credibility score
    
    All scores are explainable with detailed breakdowns.
    """
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def calculate_student_score(
        self,
        student: Student,
        job: Job
    ) -> Dict:
        """
        Calculate comprehensive score for a student-job pair.
        
        Args:
            student: Student model instance
            job: Job model instance
        
        Returns:
            Dict with scores and detailed breakdown
        """
        # Calculate individual component scores (0-100 scale)
        skill_result = self._calculate_skill_score(student, job)
        project_result = self._calculate_project_score(student, job)
        internship_result = self._calculate_internship_score(student, job)
        academic_result = self._calculate_academic_score(student, job)
        trust_result = self._calculate_trust_score(student)
        
        # Apply weights
        weighted_skill = skill_result["score"] * (job.skill_weight / 100)
        weighted_project = project_result["score"] * (job.project_weight / 100)
        weighted_internship = internship_result["score"] * (job.internship_weight / 100)
        weighted_academic = academic_result["score"] * (job.academic_weight / 100)
        weighted_trust = trust_result["score"] * (job.trust_weight / 100)
        
        total_score = (
            weighted_skill + weighted_project + 
            weighted_internship + weighted_academic + weighted_trust
        )
        
        # Determine AI recommendation
        ai_recommendation = self._get_ai_recommendation(total_score, skill_result)
        
        return {
            "total_score": round(Decimal(total_score), 2),
            "skill_score": round(Decimal(skill_result["score"]), 2),
            "project_score": round(Decimal(project_result["score"]), 2),
            "internship_score": round(Decimal(internship_result["score"]), 2),
            "academic_score": round(Decimal(academic_result["score"]), 2),
            "trust_score": round(Decimal(trust_result["score"]), 2),
            "ai_recommendation": ai_recommendation["level"],
            "ai_notes": ai_recommendation["notes"],
            "score_breakdown": {
                "skill_match": skill_result,
                "project_relevance": project_result,
                "internship_relevance": internship_result,
                "academic": academic_result,
                "trust": trust_result,
                "weights_applied": {
                    "skill": job.skill_weight,
                    "project": job.project_weight,
                    "internship": job.internship_weight,
                    "academic": job.academic_weight,
                    "trust": job.trust_weight
                }
            }
        }
    
    def _calculate_skill_score(self, student: Student, job: Job) -> Dict:
        """Calculate skill matching score."""
        required_skills = job.required_skills or []
        preferred_skills = job.preferred_skills or []
        student_skills = student.skills or []
        
        if not required_skills and not preferred_skills:
            return {"score": 50, "matched": [], "missing": [], "match_percentage": 50}
        
        # Create skill lookup (case-insensitive)
        student_skill_names = {s.get("name", "").lower() for s in student_skills}
        student_skill_proficiency = {
            s.get("name", "").lower(): s.get("proficiency", "beginner") 
            for s in student_skills
        }
        
        # Calculate required skill match
        matched_required = []
        missing_required = []
        required_score = 0
        total_required_weight = sum(s.get("weight", 10) for s in required_skills)
        
        for skill in required_skills:
            skill_name = skill.get("name", "").lower()
            weight = skill.get("weight", 10)
            min_prof = skill.get("min_proficiency", "beginner")
            
            if skill_name in student_skill_names:
                # Check proficiency level
                prof_order = {"beginner": 1, "intermediate": 2, "advanced": 3, "expert": 4}
                student_prof = student_skill_proficiency.get(skill_name, "beginner")
                
                if prof_order.get(student_prof, 1) >= prof_order.get(min_prof, 1):
                    matched_required.append(skill.get("name"))
                    required_score += weight
                else:
                    matched_required.append(f"{skill.get('name')} (lower proficiency)")
                    required_score += weight * 0.5
            else:
                missing_required.append(skill.get("name"))
        
        # Calculate preferred skill match
        matched_preferred = []
        preferred_score = 0
        total_preferred_weight = sum(s.get("weight", 5) for s in preferred_skills)
        
        for skill in preferred_skills:
            skill_name = skill.get("name", "").lower()
            weight = skill.get("weight", 5)
            
            if skill_name in student_skill_names:
                matched_preferred.append(skill.get("name"))
                preferred_score += weight
        
        # Calculate final score (required: 70%, preferred: 30%)
        if total_required_weight > 0:
            required_pct = (required_score / total_required_weight) * 100
        else:
            required_pct = 50
        
        if total_preferred_weight > 0:
            preferred_pct = (preferred_score / total_preferred_weight) * 100
        else:
            preferred_pct = 0
        
        final_score = (required_pct * 0.7) + (preferred_pct * 0.3)
        match_percentage = len(matched_required) / max(len(required_skills), 1) * 100
        
        return {
            "score": min(final_score, 100),
            "matched_required": matched_required,
            "missing_required": missing_required,
            "matched_preferred": matched_preferred,
            "match_percentage": round(match_percentage, 1)
        }
    
    def _calculate_project_score(self, student: Student, job: Job) -> Dict:
        """Calculate project relevance score."""
        projects = student.projects or []
        required_skills = job.required_skills or []
        
        if not projects:
            return {"score": 0, "relevant_projects": [], "top_project": None}
        
        required_skill_names = {s.get("name", "").lower() for s in required_skills}
        
        relevant_projects = []
        
        for project in projects:
            tech_stack = project.get("tech_stack", [])
            tech_stack_lower = {t.lower() for t in tech_stack}
            
            # Calculate overlap
            overlap = tech_stack_lower & required_skill_names
            relevance = len(overlap) / max(len(required_skill_names), 1)
            
            # Bonus for having GitHub/demo links (evidence)
            evidence_bonus = 0
            if project.get("github_url"):
                evidence_bonus += 0.1
            if project.get("demo_url"):
                evidence_bonus += 0.1
            
            total_relevance = min(relevance + evidence_bonus, 1.0)
            
            if total_relevance > 0.2:
                relevant_projects.append({
                    "title": project.get("title"),
                    "relevance": round(total_relevance * 100, 1),
                    "matched_skills": list(overlap)
                })
        
        # Sort by relevance
        relevant_projects.sort(key=lambda x: x["relevance"], reverse=True)
        
        # Score based on best projects
        if relevant_projects:
            # Top 3 projects weighted average
            top_projects = relevant_projects[:3]
            weights = [0.5, 0.3, 0.2][:len(top_projects)]
            weighted_score = sum(
                p["relevance"] * w 
                for p, w in zip(top_projects, weights)
            )
            score = weighted_score / sum(weights[:len(top_projects)])
        else:
            score = max(len(projects) * 5, 20)  # Base score for having projects
        
        return {
            "score": min(score, 100),
            "relevant_projects": relevant_projects[:3],
            "top_project": relevant_projects[0]["title"] if relevant_projects else None,
            "total_projects": len(projects)
        }
    
    def _calculate_internship_score(self, student: Student, job: Job) -> Dict:
        """
        Calculate internship/experience relevance score.
        
        Root-cause fix: Always reads from the live student.internships field.
        Base score is awarded for any internship entry, regardless of date parsing.
        This ensures students who have filled in experience always receive credit.
        """
        internships = student.internships or []
        
        if not internships:
            return {"score": 0, "total_experience_months": 0, "relevant_experience": [], "total_internships": 0}
        
        required_skill_names = {
            s.get("name", "").lower() 
            for s in (job.required_skills or [])
        }
        
        total_months = 0
        relevant_experience = []
        
        for internship in internships:
            skills_used = internship.get("skills_used", []) or []
            skills_lower = {s.lower() for s in skills_used if isinstance(s, str)}
            
            # Calculate duration — always at least 1 month per entry
            months = self._calculate_duration_months(
                internship.get("start_date"),
                internship.get("end_date")
            )
            total_months += months
            
            # Calculate relevance
            if required_skill_names:
                overlap = skills_lower & required_skill_names
                relevance = len(overlap) / len(required_skill_names)
            else:
                # No required skills defined on job — treat all experience as relevant
                relevance = 0.5
            
            # Include in relevant list if even slightly relevant or has duration
            if relevance > 0.05 or months >= 1:
                relevant_experience.append({
                    "company": internship.get("company", "Unknown"),
                    "role": internship.get("role", "Intern"),
                    "months": months,
                    "relevance": round(relevance * 100, 1)
                })
        
        # Score calculation
        # Base: 20 points per internship (max 60)
        base_score = min(len(internships) * 20, 60)
        
        # Duration bonus: 5 points per month of experience (max 30)
        duration_bonus = min(total_months * 5, 30)
        
        # Relevance bonus (max 10 points)
        if relevant_experience:
            avg_relevance = sum(e["relevance"] for e in relevant_experience) / len(relevant_experience)
            relevance_bonus = avg_relevance * 0.1
        else:
            relevance_bonus = 0
        
        score = base_score + duration_bonus + relevance_bonus
        
        return {
            "score": min(score, 100),
            "total_experience_months": total_months,
            "relevant_experience": relevant_experience[:3],
            "total_internships": len(internships)
        }
    
    def _calculate_academic_score(self, student: Student, job: Job) -> Dict:
        """Calculate academic score."""
        cgpa = float(student.cgpa) if student.cgpa else 0
        backlogs = student.active_backlogs or 0
        min_cgpa = float(job.min_cgpa) if job.min_cgpa else 0
        max_backlogs = job.max_backlogs or 0
        
        # Check eligibility
        eligible = cgpa >= min_cgpa and backlogs <= max_backlogs
        
        # CGPA score (0-70 points)
        # 10.0 CGPA = 70 points, scaled linearly from 6.0
        if cgpa >= 6.0:
            cgpa_score = ((cgpa - 6.0) / 4.0) * 70
        else:
            cgpa_score = 0
        
        # Backlog penalty (max -30 points)
        backlog_penalty = min(backlogs * 10, 30)
        
        # 10th/12th bonus (max 10 points) - read from JSONB education fields
        school_bonus = 0
        edu_10th = student.education_10th or {}
        edu_12th = student.education_12th or {}
        tenth_pct = edu_10th.get('percentage')
        twelfth_pct = edu_12th.get('percentage')
        if tenth_pct and float(tenth_pct) >= 90:
            school_bonus += 5
        if twelfth_pct and float(twelfth_pct) >= 90:
            school_bonus += 5
        
        score = max(cgpa_score - backlog_penalty + school_bonus, 0)
        
        return {
            "score": min(score, 100),
            "cgpa": cgpa,
            "meets_minimum": cgpa >= min_cgpa,
            "backlogs": backlogs,
            "eligible": eligible
        }
    
    def _calculate_trust_score(self, student: Student) -> Dict:
        """Get student's trust/credibility score."""
        trust = float(student.trust_score) if student.trust_score else 50
        
        # Map to levels
        if trust >= 80:
            level = "High"
        elif trust >= 60:
            level = "Medium"
        else:
            level = "Low"
        
        return {
            "score": trust,
            "level": level,
            "breakdown": student.credibility_breakdown or {}
        }
    
    def _calculate_duration_months(
        self,
        start_date: Optional[str],
        end_date: Optional[str]
    ) -> int:
        """Calculate duration in months between dates."""
        if not start_date:
            return 1
        
        try:
            # Parse YYYY-MM format
            start = datetime.strptime(start_date, "%Y-%m")
            end = datetime.strptime(end_date, "%Y-%m") if end_date else datetime.now()
            
            months = (end.year - start.year) * 12 + (end.month - start.month)
            return max(months, 1)
        except:
            return 1
    
    def _get_ai_recommendation(self, total_score: float, skill_result: Dict) -> Dict:
        """Generate AI recommendation based on scores."""
        skill_match = skill_result.get("match_percentage", 0)
        
        if total_score >= 85 and skill_match >= 80:
            return {
                "level": "highly_recommended",
                "notes": "Strong candidate with excellent skill alignment and profile strength."
            }
        elif total_score >= 70:
            return {
                "level": "recommended",
                "notes": "Good candidate meeting most requirements."
            }
        elif total_score >= 50:
            return {
                "level": "neutral",
                "notes": "Meets basic criteria but may lack some required skills."
            }
        else:
            return {
                "level": "not_recommended",
                "notes": "Below threshold for core requirements."
            }
    
    async def rank_job_candidates(
        self,
        job_id: uuid.UUID,
        recalculate: bool = False
    ) -> List[Enrollment]:
        """
        Rank all enrolled candidates for a job.
        
        Args:
            job_id: Job UUID
            recalculate: Force recalculation even if scores exist
        
        Returns:
            Ordered list of enrollments with scores
        """
        print(f"DEBUG: rank_job_candidates called for job {job_id}")
        
        # Get job
        job_result = await self.db.execute(
            select(Job).where(Job.id == job_id)
        )
        job = job_result.scalar_one_or_none()
        
        if not job:
            print(f"DEBUG: Job {job_id} not found in ranking service")
            return []
        
        print(f"DEBUG: Ranking candidates for job {job.title} ({job.id})")
        
        # Get enrollments with students
        enrollments_result = await self.db.execute(
            select(Enrollment, Student)
            .join(Student, Enrollment.student_id == Student.id)
            .where(Enrollment.job_id == job_id)
        )
        
        rows = enrollments_result.fetchall()
        print(f"DEBUG: Found {len(rows)} enrollments in DB query")
        
        enrollments = []
        for enrollment, student in rows:
            print(f"DEBUG: Processing enrollment {enrollment.id} for student {student.name}")
            try:
                # --- Root-cause fix: smart staleness detection ---
                # Recalculate if:
                #   1. Caller explicitly forces it (recalculate=True), e.g. after weight change,
                #   2. No score has ever been computed (first time), OR
                #   3. The student updated their profile AFTER the last score calculation.
                #      This ensures that profile changes (new internships, skills, etc.)
                #      are always reflected in the ranking without needing a manual trigger.
                scores_stale = (
                    not enrollment.scores_calculated_at or            # Never scored
                    not enrollment.total_score or                      # Score is 0/None
                    (                                                  # Profile updated after last score
                        student.updated_at and
                        enrollment.scores_calculated_at and
                        student.updated_at > enrollment.scores_calculated_at
                    )
                )

                if recalculate or scores_stale:
                    reason = "forced" if recalculate else ("never scored" if not enrollment.scores_calculated_at else "profile updated after last scoring")
                    print(f"DEBUG: Recalculating scores for student {student.id} (reason: {reason})")
                    scores = await self.calculate_student_score(student, job)
                    
                    enrollment.total_score = scores["total_score"]
                    enrollment.skill_score = scores["skill_score"]
                    enrollment.project_score = scores["project_score"]
                    enrollment.internship_score = scores["internship_score"]
                    enrollment.academic_score = scores["academic_score"]
                    enrollment.trust_score = scores["trust_score"]
                    enrollment.score_breakdown = scores["score_breakdown"]
                    enrollment.ai_recommendation = scores["ai_recommendation"]
                    enrollment.ai_notes = scores["ai_notes"]
                    enrollment.scores_calculated_at = datetime.utcnow()
                    print(f"DEBUG: Score recalculated: {enrollment.total_score}")
                else:
                    print(f"DEBUG: Using cached score {enrollment.total_score} for student {student.name} (profile unchanged since last scoring)")
            except Exception as e:
                import traceback
                traceback.print_exc()
                print(f"DEBUG: Error calculating score for enrollment {enrollment.id}: {e}")
                if not enrollment.total_score:
                    enrollment.total_score = 0
                    enrollment.ai_notes = f"Error calculating score: {str(e)}"
            
            # Always append so enrollment is visible even if scoring failed
            enrollments.append(enrollment)

        
        # Sort by total score descending
        enrollments.sort(key=lambda e: float(e.total_score or 0), reverse=True)
        
        # Assign ranks
        for rank, enrollment in enumerate(enrollments, 1):
            enrollment.rank = rank
            if len(enrollments) > 1:
                enrollment.percentile = round(
                    Decimal((len(enrollments) - rank) / len(enrollments) * 100),
                    2
                )
        
        try:
            await self.db.commit()
            print("DEBUG: Scores committed to DB")
        except Exception as e:
            print(f"DEBUG: Error committing scores: {e}")
            await self.db.rollback()
        
        return enrollments


def get_ranking_service(db: AsyncSession) -> RankingService:
    """Factory function for RankingService."""
    return RankingService(db)
