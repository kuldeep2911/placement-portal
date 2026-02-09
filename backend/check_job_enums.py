"""Check JobStatus and JobType enum values."""
import asyncio
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

os.environ['POSTGRES_HOST'] = '127.0.0.1'
os.environ['POSTGRES_PORT'] = '5432'
os.environ['POSTGRES_USER'] = 'postgres'
os.environ['POSTGRES_PASSWORD'] = 'Kuldeep@2004'
os.environ['POSTGRES_DB'] = 'placement_portal_new'

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from urllib.parse import quote_plus

password = quote_plus("Kuldeep@2004")
DATABASE_URL = f"postgresql+asyncpg://postgres:{password}@127.0.0.1:5432/placement_portal_new"

async def check():
    engine = create_async_engine(DATABASE_URL, echo=False)
    
    async with engine.begin() as conn:
        print("\n--- JobStatus Enum ---")
        result = await conn.execute(text("""
            SELECT enumlabel FROM pg_enum 
            WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'jobstatus')
            ORDER BY enumsortorder
        """))
        print(f"Values: {[r[0] for r in result.fetchall()]}")
        
        print("\n--- JobType Enum ---")
        result = await conn.execute(text("""
            SELECT enumlabel FROM pg_enum 
            WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'jobtype')
            ORDER BY enumsortorder
        """))
        print(f"Values: {[r[0] for r in result.fetchall()]}")

    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(check())
