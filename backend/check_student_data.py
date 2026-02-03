from sqlalchemy import create_engine, text
from urllib.parse import quote_plus

password = quote_plus('Kuldeep@2004')
DATABASE_URL = f'postgresql://postgres:{password}@127.0.0.1:5432/placement_portal_new'
engine = create_engine(DATABASE_URL)

with engine.connect() as conn:
    result = conn.execute(text(
        "SELECT name, registration_number, course, branch, year, batch, cgpa, "
        "active_backlogs, email, phone FROM students LIMIT 3"
    )).fetchall()
    
    for s in result:
        print(f"Name: {s[0]}")
        print(f"  Reg: {s[1]}")
        print(f"  Course: {s[2]}")  
        print(f"  Branch: {s[3]}")
        print(f"  Year: {s[4]}")
        print(f"  Batch: {s[5]}")
        print(f"  CGPA: {s[6]}")
        print(f"  Backlogs: {s[7]}")
        print(f"  Email: {s[8]}")
        print(f"  Phone: {s[9]}")
        print("---")
