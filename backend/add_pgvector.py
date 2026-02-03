"""
Database Migration: Enable pgvector and add embedding columns
Run this script ONCE to set up the vector search infrastructure.
"""
import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
from app.config import settings


async def run_migration():
    print("🔧 Connecting to database...")
    engine = create_async_engine(settings.DATABASE_URL)
    
    async with engine.begin() as conn:
        # Step 1: Enable pgvector extension
        print("🔌 Enabling pgvector extension...")
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector;"))
        
        # Step 2: Add profile_text column
        print("📝 Adding profile_text column...")
        await conn.execute(text("""
            ALTER TABLE students 
            ADD COLUMN IF NOT EXISTS profile_text TEXT;
        """))
        
        # Step 3: Add profile_embedding column (1536 dimensions for text-embedding-3-small)
        print("🧠 Adding profile_embedding column...")
        await conn.execute(text("""
            ALTER TABLE students 
            ADD COLUMN IF NOT EXISTS profile_embedding vector(1536);
        """))
        
        # Step 4: Create HNSW index for fast cosine similarity search
        print("⚡ Creating HNSW index for vector search...")
        await conn.execute(text("""
            CREATE INDEX IF NOT EXISTS idx_students_embedding 
            ON students USING hnsw (profile_embedding vector_cosine_ops);
        """))
        
    print("✅ Migration complete!")
    print("   - pgvector extension enabled")
    print("   - profile_text column added")
    print("   - profile_embedding column added (vector(1536))")
    print("   - HNSW index created for cosine similarity")
    
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(run_migration())
