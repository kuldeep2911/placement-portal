"""
Embedding Population Script
Backfills embeddings for all existing students in batches.
Uses LOCAL sentence-transformers model (no API key needed).
"""
import asyncio
import time
from datetime import datetime

from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.config import settings
from app.models.student import Student
from app.services.embedding_service import generate_profile_text, generate_embedding


# Configuration
BATCH_SIZE = 25
SLEEP_BETWEEN_BATCHES = 0.5  # seconds (faster since local)
MAX_RETRIES = 3
FAILED_LOG_FILE = "failed_embeddings.log"


async def populate_embeddings():
    print("=" * 60)
    print("🚀 Starting Embedding Population (LOCAL Model)")
    print(f"   Batch size: {BATCH_SIZE}")
    print(f"   Model: all-MiniLM-L6-v2 (384 dimensions)")
    print("=" * 60)
    
    engine = create_async_engine(settings.DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    failed_ids = []
    processed_count = 0
    success_count = 0
    
    async with async_session() as session:
        # Get all students without embeddings (check profile_text since it's set together)
        result = await session.execute(
            select(Student).where(Student.profile_text == None)
        )
        students = result.scalars().all()
        total = len(students)
        
        print(f"📊 Found {total} students without embeddings")
        print()
        
        # Process in batches
        for i in range(0, total, BATCH_SIZE):
            batch = students[i:i + BATCH_SIZE]
            batch_num = (i // BATCH_SIZE) + 1
            total_batches = (total + BATCH_SIZE - 1) // BATCH_SIZE
            
            print(f"📦 Processing batch {batch_num}/{total_batches}...")
            
            for student in batch:
                processed_count += 1
                success = await process_student(session, student, failed_ids)
                if success:
                    success_count += 1
                
                # Progress indicator
                if processed_count % 10 == 0:
                    print(f"   Progress: {processed_count}/{total}")
            
            # Commit batch
            await session.commit()
            
            # Sleep between batches to avoid rate limits
            if i + BATCH_SIZE < total:
                print(f"   ⏳ Sleeping {SLEEP_BETWEEN_BATCHES}s...")
                time.sleep(SLEEP_BETWEEN_BATCHES)
    
    # Write failed IDs to log
    if failed_ids:
        with open(FAILED_LOG_FILE, "w") as f:
            f.write(f"# Failed embeddings - {datetime.now().isoformat()}\n")
            for fid in failed_ids:
                f.write(f"{fid}\n")
        print(f"\n⚠️  Failed IDs logged to: {FAILED_LOG_FILE}")
    
    print()
    print("=" * 60)
    print("✅ Embedding Population Complete")
    print(f"   Total processed: {processed_count}")
    print(f"   Successful: {success_count}")
    print(f"   Failed: {len(failed_ids)}")
    print("=" * 60)
    
    await engine.dispose()


async def process_student(session: AsyncSession, student: Student, failed_ids: list) -> bool:
    """Process a single student with retry logic."""
    for attempt in range(MAX_RETRIES):
        try:
            # Generate profile text
            profile_text = generate_profile_text(student)
            
            # Generate embedding
            embedding = generate_embedding(profile_text)
            
            if embedding is None:
                if attempt == MAX_RETRIES - 1:
                    failed_ids.append(str(student.id))
                    return False
                time.sleep(0.5)
                continue
            
            # Convert to PostgreSQL vector format with proper formatting
            # pgvector expects format: '[0.1, 0.2, ...]'
            embedding_str = "[" + ",".join(f"{x:.8f}" for x in embedding) + "]"
            
            # Use raw SQL with string formatting (safe since embedding is generated internally)
            query = text(f"""
                UPDATE students 
                SET profile_text = :profile_text,
                    profile_embedding = '{embedding_str}'::vector
                WHERE id = :student_id
            """)
            
            await session.execute(
                query,
                {
                    "profile_text": profile_text,
                    "student_id": str(student.id)
                }
            )
            
            return True
            
        except Exception as e:
            print(f"   ⚠️  Error processing {student.id}: {e}")
            if attempt == MAX_RETRIES - 1:
                failed_ids.append(str(student.id))
                return False
            time.sleep(0.5)
    
    return False


if __name__ == "__main__":
    asyncio.run(populate_embeddings())
