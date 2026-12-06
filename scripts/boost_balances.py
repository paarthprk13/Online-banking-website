import psycopg2
from psycopg2 import Error

DB_CONFIG = {
    'host': 'localhost',
    'user': 'postgres',
    'password': '1234',
    'database': 'securebank',
    'port': 5432
}

def boost_balances():
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        print("Boosting all account balances by $10,000...")
        cursor.execute("UPDATE Accounts SET balance = balance + 10000")
        
        conn.commit()
        print(f"[OK] Successfully added $10,000 to {cursor.rowcount} accounts.")
        
        cursor.close()
        conn.close()
    except Error as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    boost_balances()
