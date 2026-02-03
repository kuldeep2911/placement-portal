from sqlalchemy import create_engine, text
from urllib.parse import quote_plus

e = create_engine(f'postgresql://postgres:{quote_plus("Kuldeep@2004")}@127.0.0.1:5432/placement_portal')
conn = e.connect()
r = conn.execute(text('SELECT email, role FROM users'))
print("Users in database:")
for row in r.fetchall():
    print(f"  - {row[0]} ({row[1]})")
conn.close()
