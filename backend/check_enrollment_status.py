"""Check enrollment status and shortlisted_at values"""
import asyncio
from app.database import AsyncSessionLocal
from app.models.enrollment import Enrollment
from sqlalchemy import select

async def main():
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Enrollment))
        rows = result.scalars().all()
        for e in rows:
            print(f"Status: {e.status.value}, shortlisted_at: {e.shortlisted_at}, selected_at: {e.selected_at}")

if __name__ == "__main__":
    asyncio.run(main())
