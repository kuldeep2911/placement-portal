"""
Script to remove test user accounts and their associated student profiles.
Run with: python cleanup_test_data.py
"""
import asyncio
import sys
sys.path.insert(0, '.')

from sqlalchemy import select, delete, func, or_
from app.database import AsyncSessionLocal
from app.models.student import Student
from app.models.user import User, UserRole


async def cleanup_test_data():
    async with AsyncSessionLocal() as session:
        # Count all users with role STUDENT
        result = await session.execute(
            select(func.count(User.id)).where(User.role == UserRole.STUDENT)
        )
        total_student_users = result.scalar()
        print(f"Total student user accounts: {total_student_users}")
        
        # Find test users (with test/sample email patterns)
        result = await session.execute(
            select(User).where(
                User.role == UserRole.STUDENT,
                or_(
                    User.email.like('%test%'),
                    User.email.like('%sample%'),
                    User.email.like('student%@muj.manipal.edu'),  # Seeded pattern
                )
            )
        )
        test_users = result.scalars().all()
        test_count = len(test_users)
        
        print(f"\nFound {test_count} test user accounts:")
        for u in test_users[:5]:
            print(f"  - {u.email}")
        if test_count > 5:
            print(f"  ... and {test_count - 5} more")
        
        if test_count == 0:
            print("\nNo test users to delete.")
            return
        
        # Get user IDs for deletion
        test_user_ids = [u.id for u in test_users]
        
        # Delete associated student profiles first
        await session.execute(
            delete(Student).where(Student.user_id.in_(test_user_ids))
        )
        
        # Delete user accounts
        await session.execute(
            delete(User).where(User.id.in_(test_user_ids))
        )
        
        await session.commit()
        print(f"\n✅ Deleted {test_count} test user accounts and their profiles!")
        
        # Verify remaining count
        result = await session.execute(
            select(func.count(User.id)).where(User.role == UserRole.STUDENT)
        )
        remaining = result.scalar()
        print(f"Remaining student accounts: {remaining}")


if __name__ == "__main__":
    asyncio.run(cleanup_test_data())
