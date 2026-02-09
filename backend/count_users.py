"""Quick count of student users."""
import asyncio
import sys
sys.path.insert(0, '.')

from sqlalchemy import select, func
from app.database import AsyncSessionLocal
from app.models.user import User, UserRole


async def count():
    async with AsyncSessionLocal() as s:
        r = await s.execute(select(func.count(User.id)).where(User.role == UserRole.STUDENT))
        print(f"Student accounts: {r.scalar()}")

asyncio.run(count())
