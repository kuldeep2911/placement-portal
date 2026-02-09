"""Test student explorer stats logic."""
import asyncio
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

os.environ['POSTGRES_HOST'] = '127.0.0.1'
os.environ['POSTGRES_PORT'] = '5432'
os.environ['POSTGRES_USER'] = 'postgres'
os.environ['POSTGRES_PASSWORD'] = 'Kuldeep@2004'
os.environ['POSTGRES_DB'] = 'placement_portal_new'

from sqlalchemy import select, func, text, true
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from urllib.parse import quote_plus
from app.models.student import Student

password = quote_plus("Kuldeep@2004")
DATABASE_URL = f"postgresql+asyncpg://postgres:{password}@127.0.0.1:5432/placement_portal_new"

async def check():
    engine = create_async_engine(DATABASE_URL, echo=True)
    async_session = async_sessionmaker(engine, class_=AsyncSession)
    
    async with async_session() as db:
        print("\n--- Testing with NO filter ---")
        branch_filter = None
        base_filter = Student.branch == branch_filter if branch_filter else True
        
        print(f"Filter expression: {base_filter}")
        # Note: In real execution, base_filter is passed to .where()
        
        try:
            # Query 1: Total students
            query = select(func.count(Student.id))
            if branch_filter:
                query = query.where(Student.branch == branch_filter)
            
            # Simulate the "where(True)" behavior if that's what happens
            if base_filter is True:
                # Passing True to where() is problematic in some SA versions?
                # But let's see what happens if we just don't add where clause
                pass
            else:
                query = query.where(base_filter)
                
            total = await db.scalar(query)
            print(f"Total students (logic 1): {total}")
            
            # Query 2: Exact same logic as in code
            # base_filter = Student.branch == branch_filter if branch_filter else True
            # select(func.count(Student.id)).where(base_filter)
            
            stmt = select(func.count(Student.id))
            if base_filter is not True:
                stmt = stmt.where(base_filter)
                
            # If base_filter IS True, calling .where(True) might fail
            # Let's try to replicate valid SQLAlchemy usage
            
            total2 = await db.scalar(stmt)
            print(f"Total students (logic 2): {total2}")
            
        except Exception as e:
            print(f"Error test 1: {e}")

        print("\n--- Testing with 'AI&ML' filter ---")
        branch_filter = "AI&ML"
        base_filter = Student.branch == branch_filter if branch_filter else True
        
        try:
            query = select(func.count(Student.id)).where(base_filter)
            total = await db.scalar(query)
            print(f"Total students (AI&ML): {total}")
        except Exception as e:
            print(f"Error test 2: {e}")

    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(check())
