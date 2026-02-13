import sys
import os
import asyncio

# Add project root to sys.path
sys.path.append(os.getcwd())

async def main():
    print("Checking imports for config.py...")
    try:
        print("Importing app.config...")
        from app.config import settings
        
        print(f"DATABASE_URL Scheme: {settings.DATABASE_URL.split(':')[0]}")
        print("Imports successful!")
    except Exception as e:
        print(f"FAILED: Error during import: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())
