import asyncio
import sys
import os
import re
from urllib.parse import urlparse, unquote

# Add current directory to python path
sys.path.append(os.getcwd())

from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models.student import Student
from app.config import settings

# Regex to find the path after the bucket name
# Matches ".../sign/<bucket_name>/<path>" or ".../public/<bucket_name>/<path>"
BUCKET_REGEX = re.compile(f"/{settings.SUPABASE_BUCKET}/(.+)")

def clean_url(url: str) -> str:
    if not url or not url.startswith("http"):
        return url
    
    try:
        parsed = urlparse(url)
        path = unquote(parsed.path) # e.g. /storage/v1/object/sign/placement-portal/resumes/abc.pdf
        
        match = BUCKET_REGEX.search(path)
        if match:
            clean_path = match.group(1)
            print(f"  Cleaning: {url[:50]}... -> {clean_path}")
            return clean_path
        else:
            print(f"  WARNING: Could not parse path from {url}")
            return url
    except Exception as e:
        print(f"  ERROR parsing {url}: {e}")
        return url

async def fix_paths():
    print("Starting DB Cleanup...")
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(Student))
        students = result.scalars().all()
        
        count = 0
        for student in students:
            modified = False
            
            # 1. Resume
            if student.resume_url and student.resume_url.startswith("http"):
                student.resume_url = clean_url(student.resume_url)
                modified = True

            # 2. Profile Photo
            if student.profile_photo_url and student.profile_photo_url.startswith("http"):
                student.profile_photo_url = clean_url(student.profile_photo_url)
                modified = True
            
            # 3. 10th Marksheet
            if student.education_10th and student.education_10th.get("marksheet_url", "").startswith("http"):
                edu = dict(student.education_10th)
                edu["marksheet_url"] = clean_url(edu["marksheet_url"])
                student.education_10th = edu
                modified = True

            # 4. 12th Marksheet
            if student.education_12th and student.education_12th.get("marksheet_url", "").startswith("http"):
                edu = dict(student.education_12th)
                edu["marksheet_url"] = clean_url(edu["marksheet_url"])
                student.education_12th = edu
                modified = True

            # 5. Internships
            if student.internships:
                new_internships = []
                internships_modified = False
                for intern in student.internships:
                    if intern.get("certificate_url", "").startswith("http"):
                        new_intern = dict(intern)
                        new_intern["certificate_url"] = clean_url(new_intern["certificate_url"])
                        new_internships.append(new_intern)
                        internships_modified = True
                    else:
                        new_internships.append(intern)
                
                if internships_modified:
                    student.internships = new_internships
                    modified = True

            # 6. Projects
            if student.projects:
                 new_projects = []
                 projects_modified = False
                 for proj in student.projects:
                     proj_changed = False
                     new_proj = dict(proj)
                     
                     # Document URL
                     if new_proj.get("document_url") and new_proj.get("document_url", "").startswith("http"):
                         new_proj["document_url"] = clean_url(new_proj["document_url"])
                         proj_changed = True
                     
                     # Screenshots (Array)
                     if new_proj.get("screenshots"):
                         new_screenshots = []
                         shots_changed = False
                         for shot in new_proj["screenshots"]:
                             if shot.startswith("http"):
                                 new_screenshots.append(clean_url(shot))
                                 shots_changed = True
                             else:
                                 new_screenshots.append(shot)
                         if shots_changed:
                             new_proj["screenshots"] = new_screenshots
                             proj_changed = True
                             
                     if proj_changed:
                         new_projects.append(new_proj)
                         projects_modified = True
                     else:
                         new_projects.append(proj)
                         
                 if projects_modified:
                     student.projects = new_projects
                     modified = True
            
            # 7. Generic Sections with proof_url or certificate_url
            # awards, competitions, olympiads, patents, publications, extra_curricular
            generic_sections = [
                ("awards", "proof_url"),
                ("competitions", "proof_url"),
                ("olympiads", "proof_url"),
                ("patents", "proof_url"),
                ("publications", "proof_url"),
                ("extra_curricular", "proof_url"),
                ("certifications", "certificate_url"),
                ("skills", "certificate_url")
            ]
            
            for field, url_key in generic_sections:
                items = getattr(student, field)
                if items:
                    new_items = []
                    items_modified = False
                    for item in items:
                        if item.get(url_key) and item.get(url_key, "").startswith("http"):
                            new_item = dict(item)
                            new_item[url_key] = clean_url(new_item[url_key])
                            new_items.append(new_item)
                            items_modified = True
                        else:
                            new_items.append(item)
                    
                    if items_modified:
                        setattr(student, field, new_items)
                        modified = True
            
            if modified:
                count += 1
        
        if count > 0:
            print(f"Updating {count} student records...")
            await session.commit()
            print("Done.")
        else:
            print("No records needed updating.")

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(fix_paths())
