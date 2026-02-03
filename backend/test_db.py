from sqlalchemy import create_engine, text

e = create_engine('postgresql://postgres:Kuldeep%402004@127.0.0.1:5432/placement_portal')
conn = e.connect()
r = conn.execute(text("SELECT tablename FROM pg_tables WHERE schemaname='public'"))
tables = [row[0] for row in r.fetchall()]
print(f"Tables in database: {tables}")
conn.close()
