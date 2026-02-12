import sys
import os
import logging
import asyncio

# Suppress all logs
logging.basicConfig(level=logging.CRITICAL)
logging.getLogger('sqlalchemy.engine').setLevel(logging.CRITICAL)

# Add current directory to python path
sys.path.append(os.getcwd())

from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models.student import Student
from app.models.user import User

async def inspect_paths():
    async with AsyncSessionLocal() as session:
        # Fetch the first student
        result = await session.execute(select(Student).limit(1))
        student = result.scalar_one_or_none()
        
        if not student:
            print("No students found in DB.")
            return

        print(f"--- Student: {student.name} ({student.registration_number}) ---")
        print(f"Resume URL: '{student.resume_url}'")
        print(f"Profile Photo URL: '{student.profile_photo_url}'")
        
        if student.education_10th:
            print(f"10th Marksheet: '{student.education_10th.get('marksheet_url')}'")
        
        if student.education_12th:
            print(f"12th Marksheet: '{student.education_12th.get('marksheet_url')}'")
            
        if student.internships:
            for i, intern in enumerate(student.internships):
                print(f"Internship {i} Cert: '{intern.get('certificate_url')}'")

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(inspect_paths())
