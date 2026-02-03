import asyncio
from sqlalchemy import select
from sqlalchemy.orm import joinedload
from app.database import AsyncSessionLocal
from app.models.student import Student
from app.schemas.student import StudentResponse

async def test_api_response():
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(Student).options(joinedload(Student.user))
        )
        students = result.unique().scalars().all()
        
        for s in students:
            print(f"=== Student: {s.name} ===")
            print(f"Direct email field: {s.email}")
            print(f"User email: {s.user.email if s.user else 'No user'}")
            print(f"User is_active: {s.user.is_active if s.user else 'No user'}")
            
            # Test schema serialization
            try:
                response = StudentResponse.model_validate(s)
                print(f"Schema email: {response.email}")
            except Exception as e:
                print(f"Schema error: {e}")
            print("---")

if __name__ == "__main__":
    asyncio.run(test_api_response())
