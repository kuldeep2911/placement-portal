import asyncio
import sys
import os
from supabase import create_client, Client

# Add backend to path
sys.path.append(os.getcwd())

from app.config import settings
from app.core.redis import redis_client
from app.database import engine
from sqlalchemy import text

async def check_connections():
    print("--- Checking Connections ---")
    
    # 1. Supabase
    print(f"\n1. Supabase: {settings.SUPABASE_URL}")
    try:
        supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
        # Try to list buckets to verify auth
        res = supabase.storage.list_buckets()
        print(f"✅ Supabase Connection Successful. Found {len(res)} buckets.")
        # Check if our bucket exists
        bucket_names = [b.name for b in res]
        if settings.SUPABASE_BUCKET in bucket_names:
            print(f"✅ Bucket '{settings.SUPABASE_BUCKET}' exists.")
        else:
            print(f"❌ Bucket '{settings.SUPABASE_BUCKET}' NOT found. Please create it.")
    except Exception as e:
        print(f"❌ Supabase Connection Failed: {e}")

    # 2. Redis
    print(f"\n2. Redis: {settings.REDIS_HOST}:{settings.REDIS_PORT}")
    try:
        await redis_client.connect()
        await redis_client.set("test_key", "test_value", ex=10)
        val = await redis_client.get("test_key")
        if val == "test_value":
            print("✅ Redis Connection Successful (Write/Read).")
        else:
            print("❌ Redis Read Failed.")
        await redis_client.close()
    except Exception as e:
        print(f"❌ Redis Connection Failed: {e}")
        
    # 3. Database
    print(f"\n3. Database: {settings.POSTGRES_HOST}")
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
            print("✅ Database Connection Successful.")
    except Exception as e:
        print(f"❌ Database Connection Failed: {e}")

    print("\n--- Check Complete ---")

if __name__ == "__main__":
    asyncio.run(check_connections())
