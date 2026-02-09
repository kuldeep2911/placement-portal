"""
Fix database enum values back to lowercase (original working state).
"""
import asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine
from urllib.parse import quote_plus

password = quote_plus("Kuldeep@2004")
DATABASE_URL = f"postgresql+asyncpg://postgres:{password}@127.0.0.1:5432/placement_portal_new"

async def migrate():
    engine = create_async_engine(DATABASE_URL, echo=True)
    
    async with engine.begin() as conn:
        print("Step 1: Backup current role values...")
        try:
            await conn.execute(text("ALTER TABLE users ADD COLUMN role_backup VARCHAR(50)"))
        except:
            await conn.execute(text("UPDATE users SET role_backup = NULL"))
        
        # Backup with lowercase conversion
        await conn.execute(text("""
            UPDATE users SET role_backup = LOWER(role::text)
        """))
        
        print("Step 2: Dropping old role column and enum...")
        await conn.execute(text("ALTER TABLE users DROP COLUMN IF EXISTS role"))
        await conn.execute(text("DROP TYPE IF EXISTS userrole CASCADE"))
        
        print("Step 3: Creating new enum with LOWERCASE values...")
        await conn.execute(text("""
            CREATE TYPE userrole AS ENUM ('admin', 'department_admin', 'student')
        """))
        
        print("Step 4: Adding new role column...")
        await conn.execute(text("""
            ALTER TABLE users ADD COLUMN role userrole NOT NULL DEFAULT 'student'
        """))
        
        print("Step 5: Restoring role values...")
        await conn.execute(text("""
            UPDATE users SET role = role_backup::userrole
        """))
        
        print("Step 6: Dropping backup column...")
        await conn.execute(text("ALTER TABLE users DROP COLUMN role_backup"))
        
        # Verify
        result = await conn.execute(text("SELECT email, role::text FROM users"))
        print("\nFinal state:")
        for r in result.fetchall():
            print(f"  {r[0]}: '{r[1]}'")
        
        print("\n" + "=" * 60)
        print("SUCCESS: Enum values are now lowercase!")
        print("Values: admin, department_admin, student")
        print("=" * 60)
    
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(migrate())
