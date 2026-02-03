"""
Fix vector dimension for sentence-transformers model (384 vs 1536)
"""
import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
from app.config import settings


async def fix_vector_dimension():
    print("Fixing vector dimension to 384...")
    engine = create_async_engine(settings.DATABASE_URL)
    
    async with engine.begin() as conn:
        # Drop old index
        await conn.execute(text("DROP INDEX IF EXISTS idx_students_embedding"))
        print("  - Dropped old index")
        
        # Drop old column
        await conn.execute(text("ALTER TABLE students DROP COLUMN IF EXISTS profile_embedding"))
        print("  - Dropped old column")
        
        # Add new 384-dim column
        await conn.execute(text("ALTER TABLE students ADD COLUMN profile_embedding vector(384)"))
        print("  - Added 384-dim column")
        
        # Create new index
        await conn.execute(text(
            "CREATE INDEX idx_students_embedding ON students USING hnsw (profile_embedding vector_cosine_ops)"
        ))
        print("  - Created HNSW index")
    
    await engine.dispose()
    print("Done!")


if __name__ == "__main__":
    asyncio.run(fix_vector_dimension())
