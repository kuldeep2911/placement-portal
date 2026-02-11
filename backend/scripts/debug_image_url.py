import asyncio
import sys
import os

# Add backend directory to sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.database import AsyncSessionLocal
from app.models.student import Student
from sqlalchemy import select
from app.services.storage import storage_service

async def main():
    async with AsyncSessionLocal() as session:
        # Fetch the first 5 students with a profile photo
        stmt = select(Student).where(Student.profile_photo_url.isnot(None)).limit(5)
        result = await session.execute(stmt)
        students = result.scalars().all()

        if not students:
            print("No students found with profile_photo_url set.")
            return

        print(f"Found {len(students)} students with photos.")

        for s in students:
            print(f"\nStudent: {s.name} ({s.registration_number})")
            print(f"  Stored URL: {s.profile_photo_url}")
            
            if s.profile_photo_url.startswith("http"):
                print("  URL is already absolute (http). No signing needed.")
            else:
                print("  Attempting to sign URL...")
                try:
                    signed_url = await storage_service.get_signed_url(s.profile_photo_url)
                    print(f"  Signed URL: {signed_url}")
                    if not signed_url:
                        print("  [ERROR] get_signed_url returned None/Empty!")
                except Exception as e:
                    print(f"  [EXCEPTION] Error signing URL: {e}")

if __name__ == "__main__":
    if os.name == 'nt':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())
