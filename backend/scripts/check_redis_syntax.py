import sys
import os
import asyncio

# Add project root to sys.path
sys.path.append(os.getcwd())

async def main():
    print("Checking imports...")
    try:
        print("Importing app.core.redis...")
        from app.core.redis import redis_client
        
        print("Importing app.main...")
        from app.main import app
        
        print("Imports successful!")
        
        # We can't easily test connection logic without running loop/mocking, 
        # but import verifies syntax.
    except Exception as e:
        print(f"FAILED: Error during import: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())
