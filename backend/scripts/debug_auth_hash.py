import asyncio
import sys
import os

# Add the parent directory to sys.path to resolve 'app' modules
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models.user import User
from app.core.security import verify_password, hash_password

async def check_users():
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).limit(5))
        users = result.scalars().all()
        
        print(f"Found {len(users)} users.")
        for user in users:
            print(f"User: {user.email}")
            print(f"  Hash prefix: {user.password_hash[:15] if user.password_hash else 'None'}")
            
            # Test verification with a dummy password
            try:
                # Note: verify_password now uses direct bcrypt, expecting bytes or string
                is_valid = verify_password("testpassword", user.password_hash)
                print(f"  Verification result for 'testpassword': {is_valid}")
            except Exception as e:
                print(f"  Verification CRASHED: {e}")
                
            # Create a new bcrypt hash and verify it
            try:
                new_hash = hash_password("newtest")
                print(f"  New Bcrypt hash prefix: {new_hash[:15]}")
                valid_new = verify_password("newtest", new_hash)
                print(f"  Verification of new hash: {valid_new}")
            except Exception as e:
                print(f"  New hash creation/verification failed: {e}")

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(check_users())
