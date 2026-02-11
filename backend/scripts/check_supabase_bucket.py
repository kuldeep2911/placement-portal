import asyncio
import sys
import os

# Add backend directory to sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.config import settings
from supabase import create_client, Client

async def main():
    print(f"Connecting to Supabase: {settings.SUPABASE_URL}")
    print(f"Target Bucket: {settings.SUPABASE_BUCKET}")
    
    try:
        supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
        
        # List files in 'photos' folder
        print("\n--- Checking 'photos' folder ---")
        try:
            res = supabase.storage.from_(settings.SUPABASE_BUCKET).list('photos')
            if res:
                print(f"Found {len(res)} files:")
                for file in res[:5]: # Show max 5
                    print(f" - {file.get('name')} ({file.get('metadata', {}).get('mimetype')})")
                if len(res) > 5:
                    print(f" ... and {len(res)-5} more.")
            else:
                print("Folder is empty or does not exist.")
        except Exception as e:
            print(f"Error listing 'photos': {e}")

        # List files in 'resumes' folder
        print("\n--- Checking 'resumes' folder ---")
        try:
            res = supabase.storage.from_(settings.SUPABASE_BUCKET).list('resumes')
            if res:
                print(f"Found {len(res)} files:")
                for file in res[:5]:
                    print(f" - {file.get('name')}")
                if len(res) > 5:
                    print(f" ... and {len(res)-5} more.")
            else:
                print("Folder is empty or does not exist.")
        except Exception as e:
            print(f"Error listing 'resumes': {e}")
            
    except Exception as e:
        print(f"Failed to connect or list files: {e}")

if __name__ == "__main__":
    if os.name == 'nt':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())
