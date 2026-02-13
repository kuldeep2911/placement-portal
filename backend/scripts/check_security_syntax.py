import sys
import os
import asyncio

# Add project root to sys.path
sys.path.append(os.getcwd())

async def main():
    print("Checking imports for security.py...")
    try:
        print("Importing app.core.security...")
        from app.core import security
        
        print(f"PWD Context Schemes: {security.pwd_context.schemes}")
        print("Imports successful!")
    except Exception as e:
        print(f"FAILED: Error during import: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())
