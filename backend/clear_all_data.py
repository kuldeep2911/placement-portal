import asyncio
from sqlalchemy import text
from app.database import AsyncSessionLocal

async def clear_all_data():
    async with AsyncSessionLocal() as db:
        try:
            print("🚀 Starting full data cleanup (Fresh Start)...")
            
            # 1. Clear Enrollments (Foreign Keys to Students & Jobs)
            print("🗑️ Clearing enrollments...")
            await db.execute(text("TRUNCATE TABLE enrollments CASCADE"))
            
            # 2. Clear Jobs
            print("🗑️ Clearing jobs...")
            await db.execute(text("TRUNCATE TABLE jobs CASCADE"))
            
            # 3. Clear Students (Foreign Keys to Users)
            print("🗑️ Clearing students...")
            await db.execute(text("TRUNCATE TABLE students CASCADE"))
            
            # 4. Clear Upload History
            print("🗑️ Clearing upload history...")
            await db.execute(text("TRUNCATE TABLE upload_history CASCADE"))
            
            # 5. Delete Student Users (Preserve Admins)
            print("🗑️ Deleting student user accounts...")
            await db.execute(text("DELETE FROM users WHERE role::text = 'student'"))
            
            await db.commit()
            print("✅ SUCCESS: All student, job, and enrollment data cleared!")
            print("ℹ️  Admin accounts have been preserved.")
            
        except Exception as e:
            print(f"❌ Error during cleanup: {e}")
            await db.rollback()

if __name__ == "__main__":
    asyncio.run(clear_all_data())
