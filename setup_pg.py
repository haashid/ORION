import psycopg2
conn = psycopg2.connect('postgresql://postgres:postgres@127.0.0.1:5432/postgres')
conn.autocommit = True
cur = conn.cursor()
try:
    cur.execute("CREATE USER orion WITH PASSWORD 'orion_dev';")
except Exception as e:
    print(e)
try:
    cur.execute("CREATE DATABASE orion;")
except Exception as e:
    print(e)
try:
    cur.execute("GRANT ALL PRIVILEGES ON DATABASE orion TO orion;")
except Exception as e:
    print(e)
try:
    cur.execute("ALTER DATABASE orion OWNER TO orion;")
except Exception as e:
    print(e)
try:
    cur.execute("CREATE DATABASE orion_test;")
except Exception as e:
    print(e)
try:
    cur.execute("GRANT ALL PRIVILEGES ON DATABASE orion_test TO orion;")
except Exception as e:
    print(e)
try:
    cur.execute("ALTER DATABASE orion_test OWNER TO orion;")
except Exception as e:
    print(e)
print('User and Database created.')
