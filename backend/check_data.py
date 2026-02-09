"""Check User-Student relationship and branch."""
import asyncio
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

os.environ['POSTGRES_HOST'] = '127.0.0.1'
os.environ['POSTGRES_PORT'] = '5432'
os.environ['POSTGRES_USER'] = 'postgres'
os.environ['POSTGRES_PASSWORD'] = 'Kuldeep@2004'
os.environ['POSTGRES_DB'] = 'placement_portal_new'

from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from urllib.parse import quote_plus
from app.models.user import User, UserRole
from app.models.student import Student

password = quote_plus("Kuldeep@2004")
DATABASE_URL = f"postgresql+asyncpg://postgres:{password}@127.0.0.1:5432/placement_portal_new"

async def check():
    engine = create_async_engine(DATABASE_URL, echo=False)
    async_session = async_sessionmaker(engine, class_=AsyncSession)
    
    async with async_session() as db:
        print("\n--- Users ---")
        result = await db.execute(select(User.email, User.role))
        for email, role in result.fetchall():
            print(f"User: {email}, Role: {role}")
            
        print("\n--- Students ---")
        result = await db.execute(select(Student.email, Student.branch, Student.user_id))
        for email, branch, user_id in result.fetchall():
            print(f"Student: {email}, Branch: {branch}, UserID: {user_id}")
            
        print("\n--- Join Check ---")
        query = select(User.email, Student.branch).join(Student, User.id == Student.user_id)
        result = await db.execute(query)
        for email, branch in result.fetchall():
            print(f"Joined: {email}, Branch: {branch}")

    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(check())
