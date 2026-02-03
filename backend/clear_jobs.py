import asyncio
from sqlalchemy import text
from app.database import AsyncSessionLocal

async def clear_jobs():
    async with AsyncSessionLocal() as db:
        try:
            print("🗑️ Clearing job data...")
            
            # Delete enrollments first due to FK constraints
            await db.execute(text("TRUNCATE TABLE enrollments CASCADE"))
            
            # Delete jobs
            await db.execute(text("TRUNCATE TABLE jobs CASCADE"))
            
            await db.commit()
            print("✅ All job data and enrollments cleared!")
            
        except Exception as e:
            print(f"❌ Error: {e}")
            await db.rollback()

if __name__ == "__main__":
    asyncio.run(clear_jobs())
