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
from app.models.enrollment import Enrollment
from sqlalchemy import select, func

async def debug_shortlist_filter():
    # Redirect output to file
    with open('debug_filter_output.txt', 'w') as f:
        sys.stdout = f
        
        async with AsyncSessionLocal() as db:
            print("Connected to DB.")
            
            # 1. Find a job with enrollments
            result = await db.execute(select(Job))
            jobs = result.scalars().all()
            
            job_id = None
            for job in jobs:
                # check enrollments
                enrollments = await db.execute(select(Enrollment).where(Enrollment.job_id == job.id))
                enrolled_list = enrollments.scalars().all()
                if enrolled_list:
                    job_id = job.id
                    print(f"\n--- Found Job with Enrollments: {job.title} ({job.id}) ---")
                    
                    # Print status distribution
                    statuses = {}
                    for e in enrolled_list:
                        statuses[e.status.value] = statuses.get(e.status.value, 0) + 1
                    print(f"Status Distribution: {statuses}")
                    break
            
            if not job_id:
                print("No job with enrollments found. Cannot test export.")
                return

            service = ExportService(db)
            columns = ['registration_number', 'name', 'status']
            
            # Test filter with 'shortlisted', 'enrolled', 'selected'
            filters_to_test = [['shortlisted'], ['enrolled'], ['shortlisted', 'enrolled', 'selected', 'rejected']]
            
            for status_filter in filters_to_test:
                print(f"\n--- Testing Filter: {status_filter} ---")
                
                # Check how many should match
                expected_count = 0
                for s in status_filter:
                    expected_count += statuses.get(s, 0)
                print(f"Expected count based on status: {expected_count}")
                
                data_xlsx, filename_xlsx = await service.export_enrollments(
                    job_id, 
                    fields=columns, 
                    format='xlsx',
                    status_filter=status_filter
                )
                
                print(f"XLSX Result Size: {len(data_xlsx)} bytes")
                # Pandas to_excel output usually has some header bytes even if empty, but let's see.
                if len(data_xlsx) > 0:
                     print("Export generated successfully.")
                else:
                     print("Export returned empty bytes.")

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(debug_shortlist_filter())
