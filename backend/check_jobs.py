"""Check Job table."""
import asyncio
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

os.environ['POSTGRES_HOST'] = '127.0.0.1'
os.environ['POSTGRES_PORT'] = '5432'
os.environ['POSTGRES_USER'] = 'postgres'
os.environ['POSTGRES_PASSWORD'] = 'Kuldeep@2004'
os.environ['POSTGRES_DB'] = 'placement_portal_new'

from sqlalchemy import select, func, text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from urllib.parse import quote_plus
from app.models.job import Job, JobStatus

password = quote_plus("Kuldeep@2004")
DATABASE_URL = f"postgresql+asyncpg://postgres:{password}@127.0.0.1:5432/placement_portal_new"

async def check():
    engine = create_async_engine(DATABASE_URL, echo=False)
    async_session = async_sessionmaker(engine, class_=AsyncSession)
    
    async with async_session() as db:
        print("\n--- Jobs ---")
        result = await db.execute(select(Job.title, Job.status, Job.type))
        jobs = result.fetchall()
        print(f"Total Jobs: {len(jobs)}")
        for title, status, type_ in jobs:
            print(f"Title: {title}, Status: {status}, Type: {type_}")
            
        print("\n--- Query Test ---")
        try:
            count = await db.scalar(select(func.count()).select_from(Job).where(Job.status == JobStatus.ACTIVE))
            print(f"Active Jobs Count (ORM): {count}")
        except Exception as e:
            print(f"Error querying active jobs: {e}")
            
            # Try raw SQL to see what's stored
            print("Try Raw SQL query...")

    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(check())
