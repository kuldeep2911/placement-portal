"""Analytics Service - Dashboard analytics and statistics"""
from decimal import Decimal
from typing import Dict, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text, true, literal_column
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
        """Get skill distribution using efficient SQL aggregation."""
        # Query: Unnest skills array, group by skill name, count desc
        skill_alias = func.jsonb_array_elements(Student.skills).alias("skill")
        
        # Subquery: Extract all skill names
        subq = select(
            func.lower(literal_column("skill.value").op("->>")("name")).label("skill_name")
        ).select_from(Student).join(
            skill_alias, 
            true(),
            isouter=True
        )

        if branch_filter:
            subq = subq.where(Student.branch == branch_filter)
            
        subq = subq.subquery()
        
        # Main Query: Group by skill_name from subquery
        stmt = select(
            subq.c.skill_name,
            func.count().label("count")
        ).group_by(subq.c.skill_name).order_by(func.count().desc()).limit(20)
        
        result = await self.db.execute(stmt)
        return [{"name": row.skill_name.title(), "count": row.count} for row in result.fetchall() if row.skill_name]
    
    async def get_skill_demand(self) -> List[Dict]:
        """Get skill demand from active job postings using SQL aggregation."""
        # Query: Unnest required_skills from Jobs, group by name
        skill_alias = func.jsonb_array_elements(Job.required_skills).alias("skill")
        
        # Subquery: Extract all skill names
        subq = select(
            func.lower(literal_column("skill.value").op("->>")("name")).label("skill_name")
        ).select_from(Job).join(
            skill_alias,
            true(),
            isouter=True
        ).where(
            Job.status == JobStatus.ACTIVE
        ).subquery()

        # Main Query: Group by skill_name from subquery
        stmt = select(
            subq.c.skill_name,
            func.count().label("count")
        ).group_by(subq.c.skill_name).order_by(func.count().desc()).limit(15)

        result = await self.db.execute(stmt)
        return [{"name": row.skill_name.title(), "demand": row.count} for row in result.fetchall() if row.skill_name]

        result = await self.db.execute(stmt)
        return [{"name": row.skill_name.title(), "demand": row.count} for row in result.fetchall() if row.skill_name]
    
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
        Analyze skill gap using SQL aggregations.
        Optimization: Fetches only aggregated counts, not full records.
        """
        from app.models.job_descriptions import JobDescription
        
        # 1. Get Market Demand (Aggregated)
        skill_alias = func.jsonb_array_elements(JobDescription.skills_extracted).alias("skill")
        base_jd = select(
            func.lower(literal_column("skill.value").op("->>")("name")).label("name")
        ).select_from(JobDescription).join(
            skill_alias,
            true(),
            isouter=True
        )
        
        if year:
            base_jd = base_jd.where(JobDescription.year == year)
            
        jd_subq = base_jd.subquery()
            
        jd_query = select(
            jd_subq.c.name,
            func.count().label("count")
        ).group_by(jd_subq.c.name)
        jd_results = await self.db.execute(jd_query)
        
        # Get total JD count for normalization
        total_jds = await self.db.scalar(select(func.count()).select_from(JobDescription)) or 1
        
        demand_map = {
            row.name: min(round((row.count / total_jds) * 100), 100)
            for row in jd_results.fetchall() if row.name
        }

        # 2. Get Student Supply (Aggregated)
        student_skill_alias = func.jsonb_array_elements(Student.skills).alias("skill")
        base_student = select(
            func.lower(literal_column("skill.value").op("->>")("name")).label("name")
        ).select_from(Student).join(
            student_skill_alias,
            true(),
            isouter=True
        )
        
        if branch_filter:
            base_student = base_student.where(Student.branch == branch_filter)
            
        student_subq = base_student.subquery()
            
        student_query = select(
            student_subq.c.name,
            func.count().label("count")
        ).group_by(student_subq.c.name)
        student_results = await self.db.execute(student_query)
        
        # Get total Student count
        total_students_query = select(func.count()).select_from(Student)
        if branch_filter:
            total_students_query = total_students_query.where(Student.branch == branch_filter)
        total_students = await self.db.scalar(total_students_query) or 1
        
        supply_map = {
            row.name: min(round((row.count / total_students) * 100), 100)
            for row in student_results.fetchall() if row.name
        }
        
        # 3. Gap Analysis
        top_demand_skills = sorted(demand_map.items(), key=lambda x: x[1], reverse=True)[:20]
        analysis = []
        
        for name, demand_pct in top_demand_skills:
            # Simple normalization map
            normalized_name = name
            if name in ["react.js", "reactjs"]: normalized_name = "react"
            if name in ["node.js", "nodejs"]: normalized_name = "node"
            
            supply_pct = supply_map.get(normalized_name, 0)
            gap = demand_pct - supply_pct
            
            analysis.append({
                "skill": normalized_name.title(),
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

    async def get_placement_funnel(self, branch_filter: Optional[str] = None) -> Dict:
        """Get placement pipeline funnel counts: enrolled → shortlisted → selected → rejected."""
        base = select(Enrollment).join(Student, Enrollment.student_id == Student.id)
        if branch_filter:
            base = base.where(Student.branch == branch_filter)

        total = await self.db.scalar(
            select(func.count()).select_from(base.subquery())
        ) or 0
        shortlisted = await self.db.scalar(
            select(func.count()).select_from(
                base.where(Enrollment.shortlisted_at.isnot(None)).subquery()
            )
        ) or 0
        selected = await self.db.scalar(
            select(func.count()).select_from(
                base.where(Enrollment.status == EnrollmentStatus.SELECTED).subquery()
            )
        ) or 0
        rejected = await self.db.scalar(
            select(func.count()).select_from(
                base.where(Enrollment.status == EnrollmentStatus.REJECTED).subquery()
            )
        ) or 0

        return {
            "enrolled": total,
            "shortlisted": shortlisted,
            "selected": selected,
            "rejected": rejected,
            "shortlist_rate": round(shortlisted / max(total, 1) * 100, 1),
            "selection_rate": round(selected / max(total, 1) * 100, 1),
        }

    async def get_branch_breakdown(self) -> List[Dict]:
        """Per-branch enrollment and placement counts."""
        from sqlalchemy import case

        result = await self.db.execute(
            select(
                Student.branch,
                func.count(Student.id).label("total_students"),
                func.count(Enrollment.id).label("total_enrolled"),
                func.count(
                    case((Enrollment.status == EnrollmentStatus.SELECTED, Enrollment.id))
                ).label("total_selected"),
            )
            .outerjoin(Enrollment, Enrollment.student_id == Student.id)
            .group_by(Student.branch)
            .order_by(func.count(Student.id).desc())
        )
        rows = result.fetchall()
        return [
            {
                "branch": r.branch,
                "total_students": r.total_students,
                "total_enrolled": r.total_enrolled,
                "total_selected": r.total_selected,
                "placement_rate": round(r.total_selected / max(r.total_students, 1) * 100, 1),
            }
            for r in rows if r.branch
        ]

    async def get_top_companies(self, branch_filter: Optional[str] = None, limit: int = 10) -> List[Dict]:
        """Get companies with most placements."""
        query = (
            select(Job.company, func.count(Enrollment.id).label("placements"))
            .join(Enrollment, Enrollment.job_id == Job.id)
            .where(Enrollment.status == EnrollmentStatus.SELECTED)
        )
        if branch_filter:
            query = query.join(Student, Enrollment.student_id == Student.id).where(
                Student.branch == branch_filter
            )
        query = query.group_by(Job.company).order_by(func.count(Enrollment.id).desc()).limit(limit)
        result = await self.db.execute(query)
        return [{"company": r.company, "placements": r.placements} for r in result.fetchall()]

    async def get_cgpa_distribution(self, branch_filter: Optional[str] = None) -> List[Dict]:
        """Get histogram of student CGPA in 0.5-point buckets."""
        query = select(Student.cgpa).where(Student.cgpa.isnot(None))
        if branch_filter:
            query = query.where(Student.branch == branch_filter)
        result = await self.db.execute(query)
        cgpas = [float(r[0]) for r in result.fetchall()]

        buckets = {}
        for cgpa in cgpas:
            # bucket: floor to nearest 0.5
            b = round(int(cgpa * 2) / 2, 1)
            label = f"{b:.1f}-{b+0.5:.1f}"
            buckets[label] = buckets.get(label, 0) + 1

        return [{"range": k, "count": v} for k, v in sorted(buckets.items())]


def get_analytics_service(db: AsyncSession) -> AnalyticsService:
    return AnalyticsService(db)

