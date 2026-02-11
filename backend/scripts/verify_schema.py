import asyncio
import sys
import os
from unittest.mock import MagicMock

# Add backend to path
sys.path.append(os.getcwd())

# MOCK app.config.settings BEFORE importing anything else
# This avoids Pydantic validation errors entirely.
from types import ModuleType

config_mock = ModuleType("app.config")
settings_mock = MagicMock()
# Mock properties used by database.py
settings_mock.DATABASE_URL = "postgresql+asyncpg://user:pass@localhost/db"
settings_mock.ECHO_SQL = False
config_mock.settings = settings_mock
sys.modules["app.config"] = config_mock

try:
    from app.database import Base
    # Import all models to ensure they are registered with Base
    from app.models.user import User
    from app.models.student import Student
    from app.models.job import Job
    from app.models.enrollment import Enrollment
    from app.models.skill import Skill
except ImportError as e:
    print(f"Import Error: {e}")
    sys.exit(1)
except Exception as e:
    print(f"Initialization Error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)

async def verify_schema():
    print("Verifying Database Schema...")
    
    # Check if models are registered
    print(f"\nRegistered Tables in Metadata: {list(Base.metadata.tables.keys())}")
    
    # Print DDL for critical tables (Constraint check)
    target_tables = ['students', 'jobs', 'enrollments', 'skills']
    
    for table_name in target_tables:
        if table_name in Base.metadata.tables:
            table = Base.metadata.tables[table_name]
            print(f"\n--- Table: {table_name} ---")
            
            # Print Constraints
            print("Constraints:")
            # Use a set to avoid duplicates if any
            constraints = set(table.constraints)
            for c in constraints:
                print(f"  - {c.name}: {c}")
                
            # Print Indexes
            print("Indexes:")
            for i in table.indexes:
                print(f"  - {i.name}: columns={[c.name for c in i.columns]}")
                
    print("\nSchema Verification Completed.")

if __name__ == "__main__":
    asyncio.run(verify_schema())
