"""
SecureBank - Flask Web Application
BCSE302L Database Management Systems Project
Demonstrates: JOIN operations, ACID transactions, Stored Functions, Indexing, Triggers
"""

from flask import Flask, request, session, make_response, jsonify
from flask_cors import CORS
import psycopg2
from psycopg2 import Error
from psycopg2.extras import RealDictCursor
from werkzeug.security import check_password_hash
from functools import wraps
import os
from datetime import datetime, timedelta
import ai_utils

app = Flask(__name__)
app.secret_key = os.urandom(24)  # For session management

# Allow cross-origin API access (for API clients / future React frontend)
CORS(app, supports_credentials=True, resources={r"/api/*": {"origins": "*"}})

# Database Configuration (PostgreSQL)
DB_CONFIG = {
    'host': 'localhost',
    'user': 'postgres',  # Change as needed (default PostgreSQL user)
    'password': '1234',  # Change as needed
    'database': 'securebank',
    'port': 5432  # Default PostgreSQL port
}


def get_db_connection():
    """Create and return database connection"""
    try:
        # Use connection string format to ensure password is properly included
        conn_string = (
            f"host={DB_CONFIG['host']} "
            f"port={DB_CONFIG['port']} "
            f"dbname={DB_CONFIG['database']} "
            f"user={DB_CONFIG['user']} "
            f"password={DB_CONFIG['password']}"
        )
        conn = psycopg2.connect(conn_string)
        return conn
    except Error as e:
        print(f"Error connecting to PostgreSQL: {e}")
        print(
            f"Attempted connection to: {DB_CONFIG['host']}:{DB_CONFIG['port']}/"
            f"{DB_CONFIG['database']} as user {DB_CONFIG['user']}"
        )
        return None


def mask_email(email: str):
    """Return a masked version of an email for display (e.g., j***@bank.com)."""
    if not email or '@' not in email:
        return None
    name, domain = email.split('@', 1)
    if len(name) <= 1:
        masked_name = '*'
    else:
        masked_name = name[0] + '***'
    return f"{masked_name}@{domain}"


def login_required(f):
    """Decorator to require login for protected routes (legacy - consider removing if unused elsewhere)"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({"ok": False, "error": "AUTH_REQUIRED"}), 401
        return f(*args, **kwargs)
    return decorated_function


def api_login_required(f):
    """Require login for JSON APIs."""
    @wraps(f)
    def decorated(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({"ok": False, "error": "AUTH_REQUIRED"}), 401
        return f(*args, **kwargs)
    return decorated


def _get_last_login_display(customer_id: int):
    conn = get_db_connection()
    if not conn:
        return None
    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute(
            """
            SELECT login_timestamp
            FROM LoginActivity
            WHERE customer_id = %s
            ORDER BY login_timestamp DESC
            LIMIT 1
            """,
            (customer_id,),
        )
        row = cursor.fetchone()
        if row and row.get("login_timestamp"):
            return row["login_timestamp"].strftime('%d %b %Y at %I:%M %p')
        return None
    except Error:
        return None
    finally:
        conn.close()


@app.route('/api/me', methods=['GET'])
def api_me():
    if 'user_id' not in session:
        return jsonify({"ok": True, "authenticated": False})
    return jsonify({
        "ok": True,
        "authenticated": True,
        "user": {
            "user_id": session.get("user_id"),
            "name": session.get("user_name"),
            "email": session.get("user_email"),
        }
    })


@app.route('/api/logout', methods=['POST'])
def api_logout():
    session.clear()
    return jsonify({"ok": True})


@app.route('/api/login', methods=['POST'])
def api_login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"ok": False, "error": "MISSING_FIELDS"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"ok": False, "error": "DB_CONNECTION"}), 500

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute(
            "SELECT customer_id, email, password_hash, full_name FROM Customers WHERE email = %s",
            (email,),
        )
        user = cursor.fetchone()
        if not user or not check_password_hash(user["password_hash"], password):
            return jsonify({"ok": False, "error": "INVALID_CREDENTIALS"}), 401

        # Login activity
        device_info = request.headers.get('User-Agent', 'Unknown device')
        ip_address = request.remote_addr
        try:
            cursor.execute(
                """
                INSERT INTO LoginActivity (customer_id, device_info, ip_address)
                VALUES (%s, %s, %s)
                """,
                (user["customer_id"], device_info, ip_address),
            )
            conn.commit()
        except Error:
            conn.rollback()

        session["user_id"] = user["customer_id"]
        session["user_name"] = user["full_name"]
        session["user_email"] = user["email"]

        resp = jsonify({
            "ok": True,
            "user": {
                "user_id": user["customer_id"],
                "name": user["full_name"],
                "email": user["email"],
            }
        })
        resp.set_cookie('last_email', user['email'], max_age=30 * 24 * 60 * 60)
        return resp
    finally:
        conn.close()


@app.route('/api/dashboard', methods=['GET'])
@api_login_required
def api_dashboard():
    conn = get_db_connection()
    if not conn:
        return jsonify({"ok": False, "error": "DB_CONNECTION"}), 500
    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute(
            """
            SELECT
                account_id,
                account_type,
                balance,
                account_number,
                ifsc_code,
                branch_name,
                created_at
            FROM Accounts
            WHERE customer_id = %s
            ORDER BY account_id
            """,
            (session["user_id"],),
        )
        accounts = cursor.fetchall()
        last_login = _get_last_login_display(session["user_id"])
        return jsonify({
            "ok": True,
            "user_name": session.get("user_name"),
            "last_login": last_login,
            "accounts": accounts,
        })
    finally:
        conn.close()


@app.route('/api/profile', methods=['GET'])
@api_login_required
def api_profile():
    conn = get_db_connection()
    if not conn:
        return jsonify({"ok": False, "error": "DB_CONNECTION"}), 500
    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute(
            """
            SELECT customer_id, full_name, email, phone, created_at
            FROM Customers
            WHERE customer_id = %s
            """,
            (session["user_id"],),
        )
        customer = cursor.fetchone()
        cursor.execute(
            """
            SELECT account_id, account_type, account_number, ifsc_code, branch_name, balance, created_at
            FROM Accounts
            WHERE customer_id = %s
            ORDER BY account_id
            """,
            (session["user_id"],),
        )
        accounts = cursor.fetchall()

        cursor.execute(
            """
            SELECT a.account_id, a.account_number, a.ifsc_code, a.branch_name, c.full_name
            FROM Accounts a
            INNER JOIN Customers c ON a.customer_id = c.customer_id
            ORDER BY c.full_name
            """
        )
        demo_accounts = cursor.fetchall()

        return jsonify({
            "ok": True,
            "customer": customer,
            "accounts": accounts,
            "demo_accounts": demo_accounts,
        })
    finally:
        conn.close()


@app.route('/api/history/<int:account_id>', methods=['GET'])
@api_login_required
def api_history(account_id: int):
    conn = get_db_connection()
    if not conn:
        return jsonify({"ok": False, "error": "DB_CONNECTION"}), 500
    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute("SELECT customer_id FROM Accounts WHERE account_id = %s", (account_id,))
        acc = cursor.fetchone()
        if not acc or acc["customer_id"] != session["user_id"]:
            return jsonify({"ok": False, "error": "NOT_FOUND"}), 404

        cursor.execute(
            "SELECT account_id, account_type, balance, account_number, ifsc_code, branch_name FROM Accounts WHERE account_id = %s",
            (account_id,),
        )
        account_info = cursor.fetchone()

        cursor.execute(
            """
            SELECT transaction_id, from_account_id, to_account_id, transaction_type, amount, status, transaction_timestamp
            FROM TransactionHistory
            WHERE from_account_id = %s OR to_account_id = %s
            ORDER BY transaction_timestamp DESC
            LIMIT 50
            """,
            (account_id, account_id),
        )
        transactions = cursor.fetchall()

        return jsonify({"ok": True, "account": account_info, "transactions": transactions})
    finally:
        conn.close()


@app.route('/api/forecast/<int:account_id>', methods=['GET'])
@api_login_required
def api_forecast(account_id: int):
    conn = get_db_connection()
    if not conn:
        return jsonify({"ok": False, "error": "DB_CONNECTION"}), 500
    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        # Get current balance
        cursor.execute("SELECT balance FROM Accounts WHERE account_id = %s", (account_id,))
        curr = cursor.fetchone()
        if not curr:
            return jsonify({"ok": False, "error": "ACCOUNT_NOT_FOUND"}), 404
        current_balance = float(curr['balance'])

        # Get daily NET change: money out is negative, money in is positive
        cursor.execute(
            """
            SELECT
                DATE(transaction_timestamp) as date,
                SUM(
                    CASE
                        WHEN from_account_id = %(aid)s THEN -amount
                        ELSE amount
                    END
                ) as net_change
            FROM TransactionHistory
            WHERE (from_account_id = %(aid)s OR to_account_id = %(aid)s)
              AND status = 'Success'
            GROUP BY DATE(transaction_timestamp)
            ORDER BY date DESC
            """,
            {"aid": account_id}
        )
        daily_changes = cursor.fetchall()

        if len(daily_changes) < 2:
            return jsonify({"ok": True, "predictions": [], "message": "Not enough transaction history"})

        # Reconstruct balance timeline walking backwards from current balance
        processed_history = []
        running_bal = current_balance
        for row in daily_changes:
            processed_history.append({"date": row['date'], "balance": running_bal})
            running_bal -= float(row['net_change'])  # undo this day's change

        # Reverse so oldest is first for regression
        processed_history = processed_history[::-1]

        predictions = ai_utils.predict_balance_trend(processed_history)
        return jsonify({"ok": True, "predictions": predictions})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500
    finally:
        conn.close()


@app.route('/api/transfer', methods=['POST'])
@api_login_required
def api_transfer():
    data = request.get_json(silent=True) or {}
    from_account_id = data.get("from_account_id")
    to_account_number = (data.get("to_account_number") or "").strip()
    amount = data.get("amount")
    beneficiary_name = (data.get("beneficiary_name") or "").strip()
    bank_name = (data.get("bank_name") or "").strip()
    ifsc = (data.get("ifsc") or "").strip()

    if not all([from_account_id, to_account_number, amount, beneficiary_name, bank_name, ifsc]):
        return jsonify({"ok": False, "error": "MISSING_FIELDS"}), 400

    try:
        from_account_id = int(from_account_id)
        amount = float(amount)
    except (TypeError, ValueError):
        return jsonify({"ok": False, "error": "INVALID_INPUT"}), 400

    if amount <= 0:
        return jsonify({"ok": False, "error": "INVALID_AMOUNT"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"ok": False, "error": "DB_CONNECTION"}), 500

    try:
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        # Ensure from account belongs to user
        cursor.execute("SELECT customer_id FROM Accounts WHERE account_id = %s", (from_account_id,))
        fa = cursor.fetchone()
        if not fa or fa["customer_id"] != session["user_id"]:
            return jsonify({"ok": False, "error": "FORBIDDEN"}), 403

        # Resolve destination by account number
        cursor.execute("SELECT account_id FROM Accounts WHERE account_number = %s", (to_account_number,))
        to_acc = cursor.fetchone()
        if not to_acc:
            return jsonify({"ok": False, "error": "DEST_NOT_FOUND"}), 404
        to_account_id = to_acc["account_id"]

        # AI Fraud Detection Check
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        cursor.execute(
            "SELECT amount FROM TransactionHistory WHERE from_account_id = %s AND status = 'Success' LIMIT 50",
            (from_account_id,)
        )
        recent_txs = cursor.fetchall()
        is_fraud_risk = ai_utils.analyze_fraud_risk(recent_txs, amount)
        cursor.close()

        # Call stored function
        cur2 = conn.cursor()
        cur2.execute("SELECT * FROM TransferFunds(%s, %s, %s)", (from_account_id, to_account_id, amount))
        res = cur2.fetchone()
        status = res[0]
        message = res[1]
        if status == "Success":
            conn.commit()
            return jsonify({
                "ok": True, 
                "status": status, 
                "message": message,
                "ai_risk_warning": is_fraud_risk
            })
        conn.rollback()
        return jsonify({"ok": False, "status": status, "message": message}), 400
    except Error as e:
        conn.rollback()
        return jsonify({"ok": False, "error": "TRANSFER_FAILED", "details": str(e)}), 500
    finally:
        conn.close()



@app.route('/')
def api_index():
    return jsonify({
        "name": "SecureBank API",
        "status": "online",
        "version": "2.0.0 (React Migration Complete)"
    })


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
