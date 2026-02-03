"""Test the student applications API to verify shortlisted_at"""
import asyncio
from app.database import AsyncSessionLocal
from app.models.enrollment import Enrollment
from app.models.job import Job
from sqlalchemy import select

async def main():
    async with AsyncSessionLocal() as db:
        # Get all enrollments with job details
        result = await db.execute(
            select(Enrollment, Job)
            .join(Job, Enrollment.job_id == Job.id)
        )
        rows = result.all()
        
        for enrollment, job in rows:
            print(f"Job: {job.title}, Status: {enrollment.status.value}, shortlisted_at: {enrollment.shortlisted_at}")

if __name__ == "__main__":
    asyncio.run(main())
