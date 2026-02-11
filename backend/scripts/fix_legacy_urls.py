import asyncio
import sys
import os

# Add backend directory to sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.database import AsyncSessionLocal
from app.models.student import Student
from sqlalchemy import select, or_

async def main():
    async with AsyncSessionLocal() as session:
        # 1. Fix Profile Photos
        stmt = select(Student).where(
            or_(
                Student.profile_photo_url.like('/api/files/%'),
                Student.profile_photo_url.like('http://localhost%'),
                Student.profile_photo_url.like('http://127.0.0.1%')
            )
        )
        result = await session.execute(stmt)
        students_photo = result.scalars().all()
        
        print(f"Found {len(students_photo)} students with broken profile_photo_url.")
        for s in students_photo:
            print(f"  Clearing photo for: {s.name} ({s.profile_photo_url})")
            s.profile_photo_url = None
            
        # 2. Fix Resumes
        stmt = select(Student).where(
            or_(
                Student.resume_url.like('/api/files/%'),
                Student.resume_url.like('http://localhost%'),
                Student.resume_url.like('http://127.0.0.1%')
            )
        )
        result = await session.execute(stmt)
        students_resume = result.scalars().all()
        
        print(f"Found {len(students_resume)} students with broken resume_url.")
        for s in students_resume:
            print(f"  Clearing resume for: {s.name} ({s.resume_url})")
            s.resume_url = None

        if students_photo or students_resume:
            await session.commit()
            print("\nSuccessfully cleared broken URLs.")
        else:
            print("\nNo broken URLs found.")

if __name__ == "__main__":
    if os.name == 'nt':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())
