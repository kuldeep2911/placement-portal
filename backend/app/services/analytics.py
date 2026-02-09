"""Analytics Service - Dashboard analytics and statistics"""
from decimal import Decimal
from typing import Dict, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.models.student import Student
from app.models.job import Job, JobStatus
from app.models.enrollment import Enrollment, EnrollmentStatus
from app.models.user import User, UserRole


class AnalyticsService:
    """Service for dashboard analytics."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def get_dashboard_stats(self, branch_filter: Optional[str] = None) -> Dict:
        """Get overview dashboard statistics."""
        # Query builders
        student_query = select(func.count()).select_from(User).where(User.role == UserRole.STUDENT)
        active_student_query = select(func.count()).select_from(User).where(
            User.role == UserRole.STUDENT, User.is_active == True
        )
        
        # Apply branch filter if provided
        if branch_filter:
            # We need to join with Student table to filter by branch
            # Note: This assumes User -> Student relationship exists and is populated
            student_query = select(func.count()).select_from(User).join(Student).where(
                User.role == UserRole.STUDENT,
                Student.branch == branch_filter
            )
            active_student_query = select(func.count()).select_from(User).join(Student).where(
                User.role == UserRole.STUDENT,
                User.is_active == True,
                Student.branch == branch_filter
            )
            
        # Total students
        total_students = await self.db.scalar(student_query)
        
        # Active students
        active_students = await self.db.scalar(active_student_query)
        
        # Active jobs (jobs are not branch specific usually, but if needed we can add filter)
        # For now, department admins see all active jobs
        active_jobs = await self.db.scalar(
            select(func.count()).select_from(Job).where(Job.status == JobStatus.ACTIVE)
        )
        # Average trust score
        trust_query = select(func.avg(Student.trust_score))
        if branch_filter:
            trust_query = trust_query.where(Student.branch == branch_filter)
            
        avg_trust = await self.db.scalar(trust_query) or 0
        
        return {
            "total_students": total_students or 0,
            "active_students": active_students or 0,
            "active_jobs": active_jobs or 0,
            "avg_trust_score": round(float(avg_trust), 1),
            "enrollment_rate": round((active_students or 0) / max(total_students or 1, 1) * 100, 1)
        }
    
    async def get_skill_distribution(self, branch_filter: Optional[str] = None) -> List[Dict]:
        """Get skill distribution across students."""
        query = select(Student.skills)
        if branch_filter:
            query = query.where(Student.branch == branch_filter)
            
        result = await self.db.execute(query)
        skill_counts = {}
        
        for (skills,) in result.fetchall():
            for skill in (skills or []):
                name = skill.get("name", "Unknown")
                skill_counts[name] = skill_counts.get(name, 0) + 1
        
        sorted_skills = sorted(skill_counts.items(), key=lambda x: x[1], reverse=True)
        return [{"name": name, "count": count} for name, count in sorted_skills[:20]]
    
    async def get_skill_demand(self) -> List[Dict]:
        """Get skill demand from active job postings."""
        result = await self.db.execute(
            select(Job.required_skills).where(Job.status == JobStatus.ACTIVE)
        )
        demand_counts = {}
        
        for (skills,) in result.fetchall():
            for skill in (skills or []):
                name = skill.get("name", "Unknown")
                demand_counts[name] = demand_counts.get(name, 0) + 1
        
        sorted_demand = sorted(demand_counts.items(), key=lambda x: x[1], reverse=True)
        return [{"name": name, "demand": count} for name, count in sorted_demand[:15]]
    
    async def get_recent_activity(self, limit: int = 10, branch_filter: Optional[str] = None) -> List[Dict]:
        """Get recent platform activity."""
        activities = []
        
        # Recent enrollments
        query = (
            select(Enrollment, Student, Job)
            .join(Student, Enrollment.student_id == Student.id)
            .join(Job, Enrollment.job_id == Job.id)
            .order_by(Enrollment.enrolled_at.desc())
            .limit(5)
        )
        
        if branch_filter:
            query = query.where(Student.branch == branch_filter)
            
        enrollments = await self.db.execute(query)
        for e, s, j in enrollments.fetchall():
            activities.append({
                "type": "enrollment",
                "message": f"{s.name} applied for {j.title} at {j.company}",
                "time": e.enrolled_at.isoformat() if e.enrolled_at else ""
            })
        
        return activities[:limit]

    async def get_skill_gap_analysis(self, year: Optional[int] = None, branch_filter: Optional[str] = None) -> Dict:
        """
        Analyze skill gap between market demand (Job Descriptions) and student supply.
        Returns supply vs demand comparison for top skills.
        """
        from app.models.job_descriptions import JobDescription
        
        # 1. Get Market Demand from JDs (Market demand is global, not branch specific)
        query = select(JobDescription.skills_extracted)
        if year:
            query = query.where(JobDescription.year == year)
            
        jd_results = await self.db.execute(query)
        demand_map = {}
        total_jds = 0
        
        for (skills_json,) in jd_results.fetchall():
            total_jds += 1
            if not skills_json: continue
            for skill in skills_json:
                name = skill.get("name", "Unknown").lower()
                # Normalize common variations
                if name in ["python programming", "python 3"]: name = "python"
                if name in ["react", "react.js", "reactjs"]: name = "react"
                if name in ["aws", "amazon web services"]: name = "aws"
                
                # Weigh by importance
                weight = 1.5 if skill.get("importance") == "High" else 1.0
                demand_map[name] = demand_map.get(name, 0) + weight
        
        # Normalize demand to percentage (frequency across JDs)
        # Avoid division by zero
        demand_base = total_jds if total_jds > 0 else 1
        normalized_demand = {
            k: min(round((v / demand_base) * 100), 100) 
            for k, v in demand_map.items()
        }
        
        # 2. Get Student Supply
        student_query = select(Student.skills)
        if branch_filter:
            student_query = student_query.where(Student.branch == branch_filter)
            
        if year:
            # Approximate current year mapping
            # current_year = datetime.now().year
            # target_grad_year = year
            # student_year = target_grad_year - current_year_base... 
            # For simplicity, we'll just check all students for now or add year filter if needed
            pass
            
        student_results = await self.db.execute(student_query)
        supply_map = {}
        total_students = 0
        
        for (skills_list,) in student_results.fetchall():
            total_students += 1
            if not skills_list: continue
            for skill in skills_list:
                name = skill.get("name", "Unknown").lower()
                # Normalize
                if name in ["python programming", "python 3"]: name = "python"
                if name in ["react", "react.js", "reactjs"]: name = "react"
                if name in ["aws", "amazon web services"]: name = "aws"
                
                supply_map[name] = supply_map.get(name, 0) + 1
                
        # Normalize supply to percentage
        supply_base = total_students if total_students > 0 else 1
        normalized_supply = {
            k: min(round((v / supply_base) * 100), 100) 
            for k, v in supply_map.items()
        }
        
        # 3. Compare and find gaps
        # We focus on skills that have high demand
        top_demand_skills = sorted(normalized_demand.items(), key=lambda x: x[1], reverse=True)[:20]
        
        analysis = []
        for skill_name, demand_pct in top_demand_skills:
            supply_pct = normalized_supply.get(skill_name, 0)
            gap = demand_pct - supply_pct
            
            analysis.append({
                "skill": skill_name.title(),
                "demand": demand_pct,
                "supply": supply_pct,
                "gap": gap,
                "status": "Critical Shortage" if gap > 30 else "Moderate Shortage" if gap > 10 else "Sufficient" if gap > -10 else "Surplus"
            })
            
        return {
            "analysis": analysis,
            "total_documents_analyzed": total_jds,
            "total_students_analyzed": total_students,
            "year": year or "All Time"
        }

    async def get_year_wise_trends(self) -> List[Dict]:
        """Get skill demand trends across different years from JDs."""
        from app.models.job_descriptions import JobDescription
        
        # Get all JDs ordered by year
        query = select(JobDescription.year, JobDescription.skills_extracted).order_by(JobDescription.year)
        results = await self.db.execute(query)
        
        # Aggregation: {year: {skill: count}}
        year_data = {}
        jd_counts = {}
        
        for year, skills in results.fetchall():
            if year not in year_data:
                year_data[year] = {}
                jd_counts[year] = 0
            
            jd_counts[year] += 1
            
            if not skills: continue
            seen_in_doc = set()
            for skill in skills:
                name = skill.get("name", "Unknown").lower()
                # Simple normalization
                if name == "react.js": name = "react"
                
                # Count distinct occurrence per document
                if name not in seen_in_doc:
                    year_data[year][name] = year_data[year].get(name, 0) + 1
                    seen_in_doc.add(name)
        
        # Convert to percentage trends for top skills
        # Find global top 10 skills to track
        global_counts = {}
        for y_skills in year_data.values():
            for k, v in y_skills.items():
                global_counts[k] = global_counts.get(k, 0) + v
        
        top_skills = [k for k, v in sorted(global_counts.items(), key=lambda x: x[1], reverse=True)[:8]]
        
        trends = []
        for year in sorted(year_data.keys()):
            count = jd_counts[year]
            if count == 0: continue
            
            entry = {"year": year}
            for skill in top_skills:
                # Percentage of JDs in that year requiring the skill
                entry[skill] = round((year_data[year].get(skill, 0) / count) * 100, 1)
            trends.append(entry)
            
        return trends


def get_analytics_service(db: AsyncSession) -> AnalyticsService:
    return AnalyticsService(db)
