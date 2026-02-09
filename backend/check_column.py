"""Check if department_branch column exists in users table."""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

os.environ['POSTGRES_HOST'] = '127.0.0.1'
os.environ['POSTGRES_PORT'] = '5432'
os.environ['POSTGRES_USER'] = 'postgres'
os.environ['POSTGRES_PASSWORD'] = 'Kuldeep@2004'
os.environ['POSTGRES_DB'] = 'placement_portal'

from sqlalchemy import create_engine, text
from urllib.parse import quote_plus

password = quote_plus("Kuldeep@2004")
DATABASE_URL = f"postgresql://postgres:{password}@127.0.0.1:5432/placement_portal"
engine = create_engine(DATABASE_URL)

with engine.connect() as conn:
    result = conn.execute(text("""
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'department_branch'
    """))
    row = result.fetchone()
    if row:
        print("SUCCESS: Column 'department_branch' exists!")
    else:
        print("MISSING: Column 'department_branch' does not exist!")
