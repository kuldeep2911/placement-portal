"""Fix shortlisted_at for rejected students who should have been shortlisted"""
import asyncio
from datetime import datetime
from app.database import AsyncSessionLocal
from app.models.enrollment import Enrollment, EnrollmentStatus
from sqlalchemy import select

async def main():
    async with AsyncSessionLocal() as db:
        # Find all rejected enrollments
        result = await db.execute(
            select(Enrollment).where(Enrollment.status == EnrollmentStatus.REJECTED)
        )
        rejected = result.scalars().all()
        
        for e in rejected:
            print(f"Fixing enrollment {e.id}: setting shortlisted_at")
            # Set shortlisted_at if not already set
            if not e.shortlisted_at:
                e.shortlisted_at = datetime.utcnow()
        
        await db.commit()
        print(f"Fixed {len(rejected)} rejected enrollments")

if __name__ == "__main__":
    asyncio.run(main())
