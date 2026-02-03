"""
Database migration script to add new student profile columns
"""
import asyncio
from sqlalchemy import text
from app.database import AsyncSessionLocal

async def migrate():
    async with AsyncSessionLocal() as db:
        try:
            print("🔧 Adding new columns to students table...")
            
            columns_to_add = [
                ("date_of_birth", "TIMESTAMP"),
                ("gender", "VARCHAR(20)"),
                ("education_10th", "JSONB DEFAULT '{}'"),
                ("education_12th", "JSONB DEFAULT '{}'"),
                ("languages", "JSONB DEFAULT '[]'"),
                ("awards", "JSONB DEFAULT '[]'"),
                ("competitions", "JSONB DEFAULT '[]'"),
                ("olympiads", "JSONB DEFAULT '[]'"),
                ("patents", "JSONB DEFAULT '[]'"),
                ("publications", "JSONB DEFAULT '[]'"),
            ]
            
            for col_name, col_type in columns_to_add:
                # Check if column exists
                check_query = text(f"""
                    SELECT column_name 
                    FROM information_schema.columns 
                    WHERE table_name='students' AND column_name='{col_name}'
                """)
                result = await db.execute(check_query)
                exists = result.fetchone()
                
                if exists:
                    print(f"  ✓ {col_name} already exists")
                else:
                    await db.execute(text(f"""
                        ALTER TABLE students 
                        ADD COLUMN {col_name} {col_type}
                    """))
                    print(f"  + Added {col_name}")
            
            await db.commit()
            print("✅ Migration completed successfully!")
            
        except Exception as e:
            print(f"❌ Error: {e}")
            import traceback
            traceback.print_exc()
            await db.rollback()

if __name__ == "__main__":
    asyncio.run(migrate())
