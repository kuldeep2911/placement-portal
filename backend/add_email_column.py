import asyncio
from sqlalchemy import text
from app.database import AsyncSessionLocal

async def add_email_column():
    async with AsyncSessionLocal() as db:
        try:
            print("🔧 Adding email column to students table...")
            
            # Check if column already exists
            check_query = text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='students' AND column_name='email'
            """)
            result = await db.execute(check_query)
            exists = result.fetchone()
            
            if exists:
                print("✅ Email column already exists.")
            else:
                # Add the column
                await db.execute(text("""
                    ALTER TABLE students 
                    ADD COLUMN email VARCHAR(255)
                """))
                
                # Create index
                await db.execute(text("""
                    CREATE INDEX IF NOT EXISTS ix_students_email ON students(email)
                """))
                
                await db.commit()
                print("✅ Email column added successfully!")
            
        except Exception as e:
            print(f"❌ Error: {e}")
            await db.rollback()

if __name__ == "__main__":
    asyncio.run(add_email_column())
