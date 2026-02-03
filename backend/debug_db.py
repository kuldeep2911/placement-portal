from sqlalchemy import create_engine, text
from urllib.parse import quote_plus
import uuid

password = quote_plus('Kuldeep@2004')
DATABASE_URL = f'postgresql://postgres:{password}@127.0.0.1:5432/placement_portal_new'
engine = create_engine(DATABASE_URL)

try:
    with engine.connect() as conn:
        print('--- JOBS ---')
        jobs = conn.execute(text('SELECT id, title, total_enrolled, status FROM jobs')).fetchall()
        job_map = {}
        for j in jobs:
            jid = str(j[0])
            print(f'Job: {j[1]} ({jid}) - Status: {j[3]} - Enrolled: {j[2]}')
            job_map[jid] = j[1]

        print('\n--- ENROLLMENTS ---')
        enrollments = conn.execute(text('SELECT id, job_id, student_id, status FROM enrollments')).fetchall()
        if not enrollments:
            print("NO ENROLLMENTS TABLE DATA!")
            
        for e in enrollments:
            jid = str(e[1])
            sid = str(e[2])
            job_name = job_map.get(jid, 'UNKNOWN JOB')
            print(f'Enrollment: {e[0]}')
            print(f'  - Job ID: {jid} ({job_name})')
            print(f'  - Student ID: {sid}')
            
            # Check if student exists
            s = conn.execute(text(f"SELECT name, branch FROM students WHERE id = '{sid}'")).fetchone()
            if s:
                print(f'  - Student Found: {s[0]} (Branch: {s[1]})')
            else:
                print(f'  - STUDENT NOT FOUND! ID: {sid}')
                
        # Check raw count
        count = conn.execute(text('SELECT count(*) FROM enrollments')).scalar()
        print(f'\nTotal Enrollments Count: {count}')

except Exception as e:
    import traceback
    traceback.print_exc()
