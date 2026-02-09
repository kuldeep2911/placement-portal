"""
Create Admin User CLI Script
Supports creating both full admins and department admins with branch assignment.

Usage:
  # Create full admin:
  python create_admin.py --email admin@muj.manipal.edu --password Admin@123

  # Create department admin:
  python create_admin.py --email cse@muj.manipal.edu --password Dept@123 --role department_admin --branch CSE
"""
import sys
import os
import argparse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bcrypt

# Set env vars before importing app modules
os.environ['POSTGRES_HOST'] = '127.0.0.1'
os.environ['POSTGRES_PORT'] = '5432'  
os.environ['POSTGRES_USER'] = 'postgres'
os.environ['POSTGRES_PASSWORD'] = 'Kuldeep@2004'
os.environ['POSTGRES_DB'] = 'placement_portal_new'

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from urllib.parse import quote_plus

from app.models.user import User, UserRole
from app.database import Base

# Database 
password = quote_plus("Kuldeep@2004")
DATABASE_URL = f"postgresql://postgres:{password}@127.0.0.1:5432/placement_portal_new"
engine = create_engine(DATABASE_URL, echo=False)
Session = sessionmaker(bind=engine)

def hash_password(pwd: str) -> str:
    return bcrypt.hashpw(pwd.encode(), bcrypt.gensalt()).decode()

def main():
    parser = argparse.ArgumentParser(description="Create Admin User")
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument("--password", default="Admin@123", help="Password (default: Admin@123)")
    parser.add_argument("--role", choices=["admin", "department_admin"], default="admin", 
                        help="Role type: admin (full) or department_admin")
    parser.add_argument("--branch", help="Branch for department admin (e.g., CSE, ECE, AIML)")
    
    args = parser.parse_args()
    
    # Validate department admin has branch
    if args.role == "department_admin" and not args.branch:
        print("ERROR: --branch is required for department_admin role")
        sys.exit(1)
    
    session = Session()
    
    try:
        # Check if exists
        existing = session.query(User).filter(User.email == args.email).first()
        if existing:
            print(f"ERROR: User with email {args.email} already exists!")
            sys.exit(1)
        
        # Determine role
        role = UserRole.ADMIN if args.role == "admin" else UserRole.DEPARTMENT_ADMIN
        
        # Create user
        admin = User(
            email=args.email,
            password_hash=hash_password(args.password),
            role=role,
            department_branch=args.branch.upper() if args.branch else None,
            is_active=True,
            is_verified=True
        )
        session.add(admin)
        session.commit()
        
        print("=" * 60)
        print("SUCCESS: Admin user created!")
        print(f"  Email: {args.email}")
        print(f"  Role: {role.value}")
        if args.branch:
            print(f"  Branch: {args.branch.upper()}")
        print(f"  Password: {args.password}")
        print("=" * 60)
        
    except Exception as e:
        session.rollback()
        print(f"ERROR: {e}")
        sys.exit(1)
    finally:
        session.close()

if __name__ == "__main__":
    main()
