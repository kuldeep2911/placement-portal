
import asyncio
import sys
import logging
from sqlalchemy import select
from urllib.parse import urlparse, unquote
from app.database import AsyncSessionLocal
from app.models.student import Student
from app.config import settings

# Disable sqlalchemy logging
logging.getLogger('sqlalchemy.engine').setLevel(logging.WARNING)

async def clean_urls():
    print(f"DEBUG: Starting cleanup... Bucket: {settings.SUPABASE_BUCKET}", flush=True)
    bucket = settings.SUPABASE_BUCKET
    
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Student))
        students = result.scalars().all()
        
        updates = 0
        
        for s in students:
            changed = False
            
            # Helper to extract path
            def get_raw_path(url):
                if not url or not url.startswith('http'):
                    return url
                
                # Expected format: .../sign/<bucket>/<path>?token=...
                # or .../public/<bucket>/<path>
                
                try:
                    parsed = urlparse(url)
                    path = unquote(parsed.path) # e.g. /storage/v1/object/sign/placement-portal/documents/...
                    
                    # Split by bucket name
                    parts = path.split(f"/{bucket}/")
                    if len(parts) > 1:
                        # Return everything after the bucket name
                        return parts[1]
                    
                    # Fallback: maybe bucket is not in path? (Unlikely for Supabase)
                    return url
                except Exception as e:
                    print(f"Error parsing URL {url}: {e}")
                    return url

            # 1. Resume
            if s.resume_url and s.resume_url.startswith('http'):
                print(f"Cleaning Resume for {s.id}", flush=True)
                s.resume_url = get_raw_path(s.resume_url)
                changed = True
                
            # 2. Profile Photo
            if s.profile_photo_url and s.profile_photo_url.startswith('http'):
                print(f"Cleaning Photo for {s.id}", flush=True)
                s.profile_photo_url = get_raw_path(s.profile_photo_url)
                changed = True
                
            # 3. 10th
            if s.education_10th and isinstance(s.education_10th, dict):
                edu = dict(s.education_10th) # Make a copy to ensure mutation
                url = edu.get('marksheet_url')
                if url and url.startswith('http'):
                    print(f"Cleaning 10th for {s.id}", flush=True)
                    edu['marksheet_url'] = get_raw_path(url)
                    s.education_10th = edu
                    changed = True

            # 4. 12th
            if s.education_12th and isinstance(s.education_12th, dict):
                edu = dict(s.education_12th)
                url = edu.get('marksheet_url')
                if url and url.startswith('http'):
                    print(f"Cleaning 12th for {s.id}", flush=True)
                    edu['marksheet_url'] = get_raw_path(url)
                    s.education_12th = edu
                    changed = True
            
            if changed:
                updates += 1
                db.add(s) # potentially redundant but safe
        
        if updates > 0:
            print(f"Committing {updates} updated students...", flush=True)
            await db.commit()
            print("Cleanup complete.", flush=True)
        else:
            print("No students needed cleanup.", flush=True)

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    
    asyncio.run(clean_urls())
