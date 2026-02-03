"""Create test admin user for development using ORM."""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import asyncio
import bcrypt

# Set env vars before importing app modules
os.environ['POSTGRES_HOST'] = '127.0.0.1'
os.environ['POSTGRES_PORT'] = '5432'  
os.environ['POSTGRES_USER'] = 'postgres'
os.environ['POSTGRES_PASSWORD'] = 'Kuldeep@2004'
os.environ['POSTGRES_DB'] = 'placement_portal'

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from urllib.parse import quote_plus

from app.models.user import User, UserRole
from app.database import Base

# Database 
password = quote_plus("Kuldeep@2004")
DATABASE_URL = f"postgresql://postgres:{password}@127.0.0.1:5432/placement_portal"
engine = create_engine(DATABASE_URL, echo=True)
Session = sessionmaker(bind=engine)

def hash_password(pwd: str) -> str:
    return bcrypt.hashpw(pwd.encode(), bcrypt.gensalt()).decode()

def main():
    session = Session()
    
    # Check if exists
    existing = session.query(User).filter(User.email == "admin@muj.manipal.edu").first()
    if existing:
        print("Admin already exists!")
        return
    
    # Create user
    admin = User(
        email="admin@muj.manipal.edu",
        password_hash=hash_password("Admin@123"),
        role=UserRole.PLACEMENT_ADMIN,
        is_active=True,
        is_verified=True
    )
    session.add(admin)
    session.commit()
    
    print("=" * 50)
    print("Admin created!")
    print("Email: admin@muj.manipal.edu")
    print("Password: Admin@123")
    print("=" * 50)

if __name__ == "__main__":
    main()
