import asyncio
import sys
import os
import logging
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy import select, text, inspect
from sqlalchemy.schema import CreateTable
from sqlalchemy.ext.declarative import declarative_base

# Add backend directory to sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.config import settings
from app.models.user import User
from app.models.student import Student
from app.models.job import Job
from app.models.enrollment import Enrollment
from app.models.file import StoredFile 
from app.models.job_descriptions import JobDescription
from app.database import Base

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Supabase Connection String
# Provided by user: postgresql://postgres.gaelabjkstvvdpbyahph:[Kuldeep@2004]@aws-1-ap-northeast-2.pooler.supabase.com:6543/postgres
# Removing brackets from password due to user formatting
SUPABASE_DB_URL = "postgresql+asyncpg://postgres.gaelabjkstvvdpbyahph:Kuldeep%402004@aws-1-ap-northeast-2.pooler.supabase.com:6543/postgres"

# Local DB URL
LOCAL_DB_URL = settings.DATABASE_URL.replace('postgresql://', 'postgresql+asyncpg://')

async def migrate_schema(target_engine):
    """Create all tables in target database."""
    logger.info("Creating tables in Supabase...")
    async with target_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Tables created successfully.")

async def migrate_data():
    """Migrate data from Local to Supabase."""
    
    # Create engines
    local_engine = create_async_engine(LOCAL_DB_URL, echo=False)
    supabase_engine = create_async_engine(SUPABASE_DB_URL, echo=False)
    
    logger.info("Connecting to databases...")
    
    # 1. Create Schema
    await migrate_schema(supabase_engine)
    
    # 2. Transfer Data
    async with local_engine.connect() as local_conn:
        async with supabase_engine.connect() as supabase_conn:
            
            # Helper to copy table
            async def copy_table(model, table_name):
                logger.info(f"Migrating table: {table_name}")
                async with AsyncSession(local_engine) as local_session:
                    result = await local_session.execute(select(model))
                    items = result.scalars().all()
                    
                    if not items:
                        logger.info(f"No data in {table_name}.")
                        return

                    logger.info(f"Found {len(items)} records in {table_name}. Inserting...")
                    
                    async with AsyncSession(supabase_engine) as supabase_session:
                        # Disable foreign key checks if possible or insert in order
                        # For simple migration, we rely on order: User -> Student -> Job -> Enrollment
                        
                        for item in items:
                            # We need to detach the item from the local session and add to supabase session
                            # However, simple add() might not work if item is attached. 
                            # Best way is to clone attributes.
                            
                            # Using merge approach or converting to dict
                            data = {c.name: getattr(item, c.name) for c in item.__table__.columns}
                            
                            # Check if exists to avoid duplicates (optional, but good for retries)
                            # For now, simplistic insert.
                            # We use 'merge' to handle existing primary keys (upsert-like behavior)
                            await supabase_session.merge(model(**data))
                        
                        await supabase_session.commit()
                    logger.info(f"Migrated {table_name} successfully.")

            # Order matters due to Foreign Keys!
            # 1. Users (No FK)
            await copy_table(User, "users")
            
            # 2. Jobs (No FK, maybe Creator ID which is User)
            await copy_table(Job, "jobs")
            
            # 3. Job Descriptions (No FK usually)
            await copy_table(JobDescription, "job_descriptions")

            # 4. Students (FK to User)
            await copy_table(Student, "students")
            
            # 5. Enrollments (FK to Student, Job)
            await copy_table(Enrollment, "enrollments")
            
            # 6. StoredFiles (If any left, though we moved to storage)
            # await copy_table(StoredFile, "stored_files") 

    await local_engine.dispose()
    await supabase_engine.dispose()
    logger.info("Migration Complete!")

if __name__ == "__main__":
    if os.name == 'nt':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(migrate_data())
