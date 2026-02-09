"""
Check all students in the database.
"""
import asyncio
import sys
sys.path.insert(0, '.')

from sqlalchemy import select, func
from app.database import AsyncSessionLocal
from app.models.student import Student


async def check_all():
    async with AsyncSessionLocal() as session:
        # Count all students
        result = await session.execute(select(func.count(Student.id)))
        total = result.scalar()
        print(f"Total students in database: {total}")
        
        # List ALL registration numbers
        result = await session.execute(
            select(Student.registration_number, Student.name)
        )
        print("\nAll students:")
        for row in result.fetchall():
            print(f"  - {row[0]}: {row[1]}")


if __name__ == "__main__":
    asyncio.run(check_all())
