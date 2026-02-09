import asyncio
from sqlalchemy import text
from app.database import AsyncSessionLocal
import sys
import os

# Add the parent directory to sys.path to resolve app imports if needed
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

async def add_profile_photo_column():
    async with AsyncSessionLocal() as db:
        try:
            print("🔧 Adding profile_photo_url column to students table...")
            
            # Check if column already exists
            check_query = text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='students' AND column_name='profile_photo_url'
            """)
            result = await db.execute(check_query)
            exists = result.fetchone()
            
            if exists:
                print("✅ profile_photo_url column already exists.")
            else:
                # Add the column
                await db.execute(text("""
                    ALTER TABLE students 
                    ADD COLUMN profile_photo_url VARCHAR(500)
                """))
                
                await db.commit()
                print("✅ profile_photo_url column added successfully!")
            
        except Exception as e:
            print(f"❌ Error: {e}")
            await db.rollback()

if __name__ == "__main__":
    asyncio.run(add_profile_photo_column())
