import asyncio
from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models.student import Student
from app.models.user import User

async def sync_student_emails():
    async with AsyncSessionLocal() as db:
        try:
            print("🔍 Checking students...")
            
            # Get all students
            result = await db.execute(select(Student))
            students = result.scalars().all()
            
            if not students:
                print("No students found in database.")
                return
            
            updated = 0
            for student in students:
                print(f"Student: {student.name}, Email: {student.email}, User ID: {student.user_id}")
                
                # If email is missing, try to get from User
                if not student.email and student.user_id:
                    user_result = await db.execute(
                        select(User).where(User.id == student.user_id)
                    )
                    user = user_result.scalar_one_or_none()
                    if user and user.email:
                        student.email = user.email
                        updated += 1
                        print(f"  -> Updated email to: {user.email}")
            
            if updated > 0:
                await db.commit()
                print(f"✅ Updated {updated} student(s) with email from User table.")
            else:
                print("✅ All students already have email populated.")
                
        except Exception as e:
            print(f"❌ Error: {e}")
            import traceback
            traceback.print_exc()
            await db.rollback()

if __name__ == "__main__":
    asyncio.run(sync_student_emails())
