
import sys
import os

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

try:
    print("Importing app.core.auth...")
    from app.core.auth import get_current_user
    print("SUCCESS: app.core.auth imported.")

    print("Importing app.routers.documents...")
    from app.routers.documents import router
    print("SUCCESS: app.routers.documents imported.")
    
    print("Importing app.services.storage...")
    from app.services.storage import storage_service
    print("SUCCESS: app.services.storage imported.")

except Exception as e:
    print(f"FAILURE: Import failed: {e}")
    import traceback
    traceback.print_exc()
