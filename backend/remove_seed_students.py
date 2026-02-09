"""
Script to remove seeded test students from the database.
Run with: python remove_seed_students.py
"""
import asyncio
import sys
sys.path.insert(0, '.')

from sqlalchemy import delete, select
from app.database import AsyncSessionLocal
from app.models.student import Student


async def remove_seed_students():
    """Remove all seeded test students (those with TEST_ prefix in registration number)"""
    async with AsyncSessionLocal() as session:
        # Count how many will be deleted
        result = await session.execute(
            select(Student).where(Student.registration_number.like('TEST_%'))
        )
        students_to_delete = result.scalars().all()
        count = len(students_to_delete)
        
        if count == 0:
            print("No seed students found to delete.")
            return
        
        print(f"Found {count} seed students to delete:")
        for s in students_to_delete[:5]:
            print(f"  - {s.registration_number}: {s.name}")
        if count > 5:
            print(f"  ... and {count - 5} more")
        
        # Confirm deletion
        confirm = input(f"\nAre you sure you want to delete {count} seed students? (yes/no): ")
        if confirm.lower() != 'yes':
            print("Deletion cancelled.")
            return
        
        # Delete the students
        await session.execute(
            delete(Student).where(Student.registration_number.like('TEST_%'))
        )
        await session.commit()
        
        print(f"\n✅ Successfully deleted {count} seed students!")


if __name__ == "__main__":
    asyncio.run(remove_seed_students())
