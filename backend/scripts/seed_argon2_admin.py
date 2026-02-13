import sys
import os
import asyncio
import logging

# Add project root to sys.path
sys.path.append(os.getcwd())

from app.database import AsyncSessionLocal
from app.models.user import User, UserRole
from app.core.security import hash_password
from sqlalchemy import select

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def seed_admin():
    logger.info("Starting Admin Seeding with Argon2...")
    
    email = "admin1@muj.manipal.edu"
    password = "admin123"
    
    # Try hashing with app logic first, fallback to direct argon2
    try:
        hashed_pwd = hash_password(password)
    except Exception as e:
        logger.warning(f"App hash_password failed ({e}), trying direct argon2...")
        from argon2 import PasswordHasher
        ph = PasswordHasher()
        hashed_pwd = ph.hash(password)

    async with AsyncSessionLocal() as session:
        try:
            # Check if user exists
            result = await session.execute(select(User).where(User.email == email))
            existing_user = result.scalar_one_or_none()
            
            if existing_user:
                logger.info(f"User {email} already exists. Updating password...")
                existing_user.password_hash = hashed_pwd
                existing_user.role = UserRole.ADMIN
                existing_user.is_active = True
                existing_user.is_verified = True
            else:
                logger.info(f"Creating new admin user {email}...")
                new_user = User(
                    email=email,
                    password_hash=hashed_pwd,
                    role=UserRole.ADMIN,
                    is_active=True,
                    is_verified=True
                )
                session.add(new_user)
            
            await session.commit()
            logger.info("Successfully seeded admin user!")
            logger.info(f"Email: {email}")
            logger.info(f"Password: {password}")
            
        except Exception as e:
            logger.error(f"Failed to seed admin: {e}")
            await session.rollback()
            raise

if __name__ == "__main__":
    if os.name == 'nt':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(seed_admin())
