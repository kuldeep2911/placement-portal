import asyncio
import asyncpg
from app.config import settings

async def create_new_db():
    print("🔌 Connecting to system database...")
    # Connect to 'postgres' database to create new DB
    try:
        sys_conn = await asyncpg.connect(
            user=settings.POSTGRES_USER,
            password=settings.POSTGRES_PASSWORD,
            host=settings.POSTGRES_HOST,
            port=settings.POSTGRES_PORT,
            database='postgres'
        )
    except Exception as e:
        print(f"❌ Failed to connect to postgres: {e}")
        return

    try:
        print("🔨 Creating database 'placement_portal_new'...")
        # Check if database exists
        result = await sys_conn.fetchval(
            "SELECT 1 FROM pg_database WHERE datname = 'placement_portal_new'"
        )
        if not result:
            await sys_conn.execute('CREATE DATABASE placement_portal_new')
            print("✅ Created database: placement_portal_new")
        else:
            print("⚠️ Database 'placement_portal_new' already exists.")
            
    except Exception as e:
        print(f"❌ Error creating database: {e}")
    finally:
        await sys_conn.close()

if __name__ == "__main__":
    asyncio.run(create_new_db())
