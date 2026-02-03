import asyncio
from sqlalchemy import text
from app.database import AsyncSessionLocal

async def clear_students():
    async with AsyncSessionLocal() as db:
        try:
            print("🗑️ Clearing student data...")
            
            # Delete students (Users with cascade will go, but let's be explicit)
            # First delete from students table
            await db.execute(text("TRUNCATE TABLE students CASCADE"))
            
            # Delete users with role 'student' (cast to text to match enum)
            await db.execute(text("DELETE FROM users WHERE role::text = 'STUDENT'"))
            
            # Also clear upload history? Assuming yes for a fresh start
            await db.execute(text("TRUNCATE TABLE upload_history CASCADE"))
            
            await db.commit()
            print("✅ All student data and upload history cleared!")
            
        except Exception as e:
            print(f"❌ Error: {e}")
            await db.rollback()

if __name__ == "__main__":
    asyncio.run(clear_students())
