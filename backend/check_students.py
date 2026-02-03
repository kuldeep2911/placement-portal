import asyncio
from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models.student import Student

async def check():
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Student))
        students = result.scalars().all()
        for s in students:
            print(f"Name: {s.name}")
            print(f"Email: {s.email}")
            print(f"Reg No: {s.registration_number}")
            print("---")

if __name__ == "__main__":
    asyncio.run(check())
