# SecureBank - Quick Start Guide

## Prerequisites
- Python 3.8+
- PostgreSQL 12+

## 1. Install Dependencies

```bash
pip install -r requirements.txt
```

## 2. Configure Database

Update credentials in `app.py` and `scripts/setup_database.py`:

```python
DB_CONFIG = {
    'host': 'localhost',
    'user': 'postgres',
    'password': '1234',       # Your PostgreSQL password
    'database': 'securebank',
    'port': 5432
}
```

## 3. Initialize Database

```bash
python scripts/setup_database.py
```

This creates the `securebank` database with tables, sample data, stored procedures, and triggers.

## 4. (Optional) Generate ML Training Data

```bash
python scripts/generate_ml_data.py
```

Generates 100 mock transactions for AI fraud detection analysis.

## 5. Start the Backend (Flask API)

```bash
python app.py
```

The API will run on **http://localhost:5000**.

## 6. Start the Frontend (React UI)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser to see the application.

## Demo Credentials

| User        | Email                   | Password      |
|-------------|-------------------------|---------------|
| John Doe    | john.doe@email.com      | password123   |
| Jane Smith  | jane.smith@email.com    | password456   |
| Bob Wilson  | bob.wilson@email.com    | password789   |

## Pages

| Page               | URL                          | DB Concept             |
|--------------------|------------------------------|------------------------|
| Login              | `/login`                     | SELECT, Authentication |
| Dashboard          | `/dashboard`                 | JOIN (Customer+Account)|
| Send Money         | `/transfer`                  | ACID, Stored Function  |
| Transaction History| `/history/<account_id>`      | B+ Tree Indexing       |
| Profile            | `/profile`                   | SELECT, Account Details|

## Troubleshooting

- **Can't connect to DB?** → Check PostgreSQL is running and credentials match
- **Stored function missing?** → Run `psql -U postgres -d securebank -f sql/stored_procedures.sql`
- **Login fails?** → Re-run `python scripts/setup_database.py` to reset demo users
