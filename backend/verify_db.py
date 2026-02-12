import asyncio
import sys
import os
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

# Add parent directory to path to import app modules
sys.path.append(os.getcwd())

from app.config import settings

async def verify_connection():
    print(f"Checking connection to: {settings.DATABASE_URL.split('@')[-1]}")
    
    try:
        # Create engine with same settings as main app
        engine = create_async_engine(
            settings.DATABASE_URL,
            echo=False,
        )
        
        async with engine.connect() as conn:
            print("Successfully connected!")
            
            # Check version
            result = await conn.execute(text("SELECT version();"))
            version = result.scalar()
            print(f"Database Version: {version}")
            
            # List tables
            print("\nListing tables in 'public' schema:")
            result = await conn.execute(text("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';"))
            tables = result.scalars().all()
            
            if not tables:
                print("WARNING: No tables found! Did you run migrations or init_db?")
            else:
                for table in tables:
                    print(f"- {table}")
                    
        await engine.dispose()
        print("\nVerification Complete.")
        
    except Exception as e:
        print(f"\nERROR: Connection failed!")
        print(f"Details: {str(e)}")

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(verify_connection())
