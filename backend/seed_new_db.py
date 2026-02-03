import asyncio
from app.database import init_db, AsyncSessionLocal
from app.models.user import User, UserRole
from app.core.security import hash_password
from sqlalchemy import select

async def seed_new_db():
    print("🌱 Initializing new database schema...")
    try:
        # Create tables
        await init_db()
        print("✅ Tables created.")
        
        async with AsyncSessionLocal() as db:
            print("👤 Seeding admin user...")
            
            # Check if admin already exists
            result = await db.execute(
                select(User).where(User.email == "admin@muj.manipal.edu")
            )
            existing = result.scalar_one_or_none()
            
            if not existing:
                admin = User(
                    email="admin@muj.manipal.edu",
                    password_hash=hash_password("admin123"),
                    role=UserRole.SUPER_ADMIN,
                    is_active=True,
                    is_verified=True
                )
                db.add(admin)
                await db.commit()
                print("✅ Super Admin created: admin@muj.manipal.edu / admin123")
            else:
                print("ℹ️  Admin user already exists.")
                
            print("✨ Database setup complete!")
            
    except Exception as e:
        print(f"❌ Error during seeding: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(seed_new_db())
