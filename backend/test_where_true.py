"""Test user of where(True) in SQLAlchemy."""
import asyncio
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

os.environ['POSTGRES_HOST'] = '127.0.0.1'
os.environ['POSTGRES_PORT'] = '5432'
os.environ['POSTGRES_USER'] = 'postgres'
os.environ['POSTGRES_PASSWORD'] = 'Kuldeep@2004'
os.environ['POSTGRES_DB'] = 'placement_portal_new'

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from urllib.parse import quote_plus
from app.models.student import Student

password = quote_plus("Kuldeep@2004")
DATABASE_URL = f"postgresql+asyncpg://postgres:{password}@127.0.0.1:5432/placement_portal_new"

async def check():
    engine = create_async_engine(DATABASE_URL, echo=True)
    async_session = async_sessionmaker(engine, class_=AsyncSession)
    
    async with async_session() as db:
        print("\n--- Testing .where(True) ---")
        try:
            # THIS IS THE CRITICAL TEST - exact code from student_explorer.py
            base_filter = True
            
            stmt = select(func.count(Student.id)).where(base_filter)
            print(f"Statement: {stmt}")
            
            result = await db.execute(stmt)
            print(f"Result: {result.scalar()}")
            
        except Exception as e:
            print(f"CRITICAL ERROR: {e}")
            print(f"Type of error: {type(e)}")

    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(check())
