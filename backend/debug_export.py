import asyncio
import sys
import os
import logging
from uuid import UUID

# Suppress SQLAlchemy logging
logging.getLogger('sqlalchemy.engine').setLevel(logging.WARNING)

sys.path.append(os.getcwd())

from app.database import AsyncSessionLocal
from app.services.export import ExportService
from app.models.job import Job
from app.models.student import Student
from sqlalchemy import select

async def debug_export():
    # Redirect output to file
    with open('debug_output.txt', 'w') as f:
        sys.stdout = f
        
        async with AsyncSessionLocal() as db:
            print("Connected to DB.")
            
            # 1. Find a job with enrollments
            result = await db.execute(select(Job))
            jobs = result.scalars().all()
            
            job_id = None
            for job in jobs:
                # check enrollments
                from app.models.enrollment import Enrollment
                enrollments = await db.execute(select(Enrollment).where(Enrollment.job_id == job.id))
                if enrollments.scalars().first():
                    job_id = job.id
                    print(f"\n--- Found Job with Enrollments: {job.title} ({job.id}) ---")
                    break
            
            if not job_id:
                print("No job with enrollments found. Cannot test export.")
                return

            service = ExportService(db)
            columns = ['registration_number', 'name', 'status']
            
            # Test CSV (Expected: Success)
            print("\n--- Testing CSV Export ---")
            data_csv, filename_csv = await service.export_enrollments(
                job_id, 
                fields=columns, 
                format='csv'
            )
            print(f"CSV Result Size: {len(data_csv)} bytes")
            print(f"CSV Filename: {filename_csv}")
            
            # Test XLSX (Expected: Failure / Empty)
            print("\n--- Testing XLSX Format ---")
            # Note: passing 'xlsx' which is what frontend sends
            data_xlsx, filename_xlsx = await service.export_enrollments(
                job_id, 
                fields=columns, 
                format='xlsx'
            )
            print(f"XLSX Result Size: {len(data_xlsx)} bytes")
            print(f"XLSX Filename: {filename_xlsx}")
            
            # Test 'excel' Format (Expected: Success if code handles it)
            print("\n--- Testing 'excel' Format ---")
            data_excel, filename_excel = await service.export_enrollments(
                job_id, 
                fields=columns, 
                format='excel'
            )
            print(f"Excel Result Size: {len(data_excel)} bytes")
            print(f"Excel Filename: {filename_excel}")

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(debug_export())
