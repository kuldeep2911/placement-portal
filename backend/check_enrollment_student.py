from sqlalchemy import create_engine, text
from urllib.parse import quote_plus

password = quote_plus('Kuldeep@2004')
DATABASE_URL = f'postgresql://postgres:{password}@127.0.0.1:5432/placement_portal_new'
engine = create_engine(DATABASE_URL)

with engine.connect() as conn:
    print("--- ENROLLMENTS WITH STUDENT DATA ---")
    result = conn.execute(text("""
        SELECT e.id, e.status, s.name, s.registration_number, s.course, s.branch, 
               s.year, s.batch, s.cgpa, s.active_backlogs, s.email, s.phone
        FROM enrollments e
        JOIN students s ON e.student_id = s.id
    """)).fetchall()
    
    for r in result:
        print(f"Enrollment ID: {r[0]}")
        print(f"  Status: {r[1]}")
        print(f"  Name: {r[2]}")
        print(f"  Reg: {r[3]}")
        print(f"  Course: {r[4]}")
        print(f"  Branch: {r[5]}")
        print(f"  Year: {r[6]}")
        print(f"  Batch: {r[7]}")
        print(f"  CGPA: {r[8]}")
        print(f"  Backlogs: {r[9]}")
        print(f"  Email: {r[10]}")
        print(f"  Phone: {r[11]}")
        print("---")
