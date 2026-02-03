import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select, delete

from app.models.student import Student
from app.models.user import User
from app.config import settings

async def clean_data():
    print("Initializing DB connection...")
    engine = create_async_engine(settings.DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with async_session() as session:
        print("Finding mock data (students with reg_no starting with TEST_)...")
        
        # Find students to identify users
        stmt = select(Student.user_id).where(Student.registration_number.like("TEST_%"))
        result = await session.execute(stmt)
        user_ids = result.scalars().all()
        
        if not user_ids:
            print("No mock data found.")
            return

        print(f"Found {len(user_ids)} mock students. Deleting associated users...")
        
        # Delete Users (Cascade should delete Students)
        # If Cascade isn't set up perfectly in DB, we might need to delete Students first.
        # But looking at models, Student has ForeignKey("users.id", ondelete="CASCADE")
        # So deleting User should delete Student.
        
        # However, to be safe and explicit:
        await session.execute(
            delete(Student).where(Student.user_id.in_(user_ids))
        )
        
        await session.execute(
            delete(User).where(User.id.in_(user_ids))
        )
        
        await session.commit()
        print(f"Successfully deleted {len(user_ids)} mock records.")

if __name__ == "__main__":
    asyncio.run(clean_data())
