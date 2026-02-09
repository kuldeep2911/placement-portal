"""
Migration script to add eligible_batch column to jobs table.
Run with: python add_eligible_batch_column.py
"""
import asyncio
import sys
sys.path.insert(0, '.')

from sqlalchemy import text
from app.database import engine


async def add_column():
    async with engine.begin() as conn:
        # Check if column exists
        result = await conn.execute(text("""
            SELECT column_name FROM information_schema.columns 
            WHERE table_name = 'jobs' AND column_name = 'eligible_batch'
        """))
        if result.fetchone():
            print("eligible_batch column already exists.")
            return
        
        # Add the column
        await conn.execute(text("""
            ALTER TABLE jobs ADD COLUMN eligible_batch VARCHAR(10)
        """))
        print("✅ eligible_batch column added successfully!")


if __name__ == "__main__":
    asyncio.run(add_column())
