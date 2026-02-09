"""
Migration script to add department_branch column to users table.
Run this to update the database schema for department admin support.
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import asyncio

# Set env vars before importing app modules
os.environ['POSTGRES_HOST'] = '127.0.0.1'
os.environ['POSTGRES_PORT'] = '5432'
os.environ['POSTGRES_USER'] = 'postgres'
os.environ['POSTGRES_PASSWORD'] = 'Kuldeep@2004'
os.environ['POSTGRES_DB'] = 'placement_portal'

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine
from urllib.parse import quote_plus

# Database
password = quote_plus("Kuldeep@2004")
DATABASE_URL = f"postgresql+asyncpg://postgres:{password}@127.0.0.1:5432/placement_portal_new"

async def migrate():
    engine = create_async_engine(DATABASE_URL, echo=True)
    
    async with engine.begin() as conn:
        # Check if column exists
        result = await conn.execute(text("""
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'users' AND column_name = 'department_branch'
        """))
        exists = result.fetchone()
        
        if exists:
            print("Column 'department_branch' already exists!")
            return
        
        # Add the column
        print("Adding 'department_branch' column to users table...")
        await conn.execute(text("""
            ALTER TABLE users 
            ADD COLUMN department_branch VARCHAR(100) NULL
        """))
        
        # Add index for performance
        print("Adding index on department_branch...")
        await conn.execute(text("""
            CREATE INDEX IF NOT EXISTS ix_users_department_branch 
            ON users (department_branch)
        """))
        
        print("=" * 60)
        print("SUCCESS: Migration completed!")
        print("  - Added column: department_branch (VARCHAR(100), nullable)")
        print("  - Added index: ix_users_department_branch")
        print("=" * 60)
    
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(migrate())
