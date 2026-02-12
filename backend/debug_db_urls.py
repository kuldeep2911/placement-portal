
import asyncio
import os
import sys
import logging
from sqlalchemy import select, text
from app.database import AsyncSessionLocal
from app.models.student import Student
from app.config import settings

# Disable sqlalchemy logging
logging.getLogger('sqlalchemy.engine').setLevel(logging.WARNING)

async def check_student_urls():
    print(f"DEBUG: Database URL: {settings.DATABASE_URL.split('@')[-1]}", file=sys.stderr) 
    
    try:
        async with AsyncSessionLocal() as db:
            print("DEBUG: Session captured", file=sys.stderr)
            # Check count
            try:
                result = await db.execute(text("SELECT count(*) FROM students"))
                count = result.scalar()
                print(f"Total students in DB: {count}", file=sys.stderr)
            except Exception as e:
                print(f"Error querying table: {e}", file=sys.stderr)
                return

            # Fetch all students
            print("DEBUG: Fetching students via ORM...", file=sys.stderr)
            result = await db.execute(select(Student))
            students = result.scalars().all()
            
            if not students:
                print("No students found via ORM.", file=sys.stderr)
            
            for s in students:
                print(f"Student ID: {s.id}", file=sys.stderr)
                # print(f"  User ID: {s.user_id}", file=sys.stderr)
                print(f"  Resume URL: {s.resume_url}", file=sys.stderr)
                # print(f"  Profile Photo URL: {s.profile_photo_url}", file=sys.stderr)
                
                if s.education_10th:
                    edu = s.education_10th
                    if isinstance(edu, dict):
                        print(f"  10th Marksheet: {edu.get('marksheet_url')}", file=sys.stderr)
                
                if s.education_12th:
                    edu = s.education_12th
                    if isinstance(edu, dict):
                        print(f"  12th Marksheet: {edu.get('marksheet_url')}", file=sys.stderr)
                
                print("-" * 30, file=sys.stderr)
    except Exception as e:
        print(f"Critical Error: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    
    print("Starting script...", file=sys.stderr)
    asyncio.run(check_student_urls())
    print("Finished script.", file=sys.stderr)
