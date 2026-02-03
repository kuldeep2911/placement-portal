import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
from app.config import settings

async def enable_extensions():
    print("Connecting to DB...")
    # direct connection to database
    engine = create_async_engine(settings.DATABASE_URL)
    
    async with engine.begin() as conn:
        print("Enabling pg_trgm extension...")
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS pg_trgm;"))
        
        print("Creating trigram index on student names...")
        # Note: GIN indexes might fail if immutable functions aren't used or locale issues, 
        # but standard generic B-tree or GIN for pg_trgm usually works.
        # User provided: CREATE INDEX IF NOT EXISTS idx_students_name_trgm ON students USING gin (name gin_trgm_ops);
        await conn.execute(text("CREATE INDEX IF NOT EXISTS idx_students_name_trgm ON students USING gin (name gin_trgm_ops);"))
        
    print("Done.")
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(enable_extensions())
