import asyncio
import sys
import os

# Add current directory to python path
sys.path.append(os.getcwd())

from app.services.storage import SupabaseStorageService
from app.config import settings

async def test_signing(path):
    print(f"Testing signing for path: '{path}'")
    print(f"Bucket: {settings.SUPABASE_BUCKET}")
    
    service = SupabaseStorageService()
    if not service.client:
        print("ERROR: Supabase client not initialized.")
        return

    url = await service.get_signed_url(path)
    if url:
        print(f"SUCCESS: Signed URL generated:")
        print(f"{url}")
    else:
        print("ERROR: Failed to generate signed URL.")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python test_signing.py <path>")
        sys.exit(1)
    
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
        
    asyncio.run(test_signing(sys.argv[1]))
