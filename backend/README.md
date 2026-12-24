# Restaurant Billing API

FastAPI backend for a single restaurant. It supports dine-in, takeaway, simulated payments and printable receipts. React is a separate project folder. The API uses Python 3.11+, SQLAlchemy, PyMySQL and TiDB Cloud. The tests use SQLite.

## Existing installation

Use the ZIP installer described in SETUP_GUIDE.md. Your migration files take precedence. Run all backend commands from this directory. For another start, run `python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000` in resbill_env.

## New installation only

Create an **empty** TiDB database and prepare the following files.

```powershell
py -3.11 -m venv resbill_env
.\resbill_env\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
New-Item -ItemType Directory -Path certs -Force
```

Put the downloaded TiDB CA in certs/isrgrootx1.pem. Set the values in .env before continuing.

| Setting | Value |
| --- | --- |
| DB_HOST, DB_PORT, DB_USER, DB_PASSWORD | TiDB Connect host, port, full username and raw password. Quote special characters in .env. |
| DB_NAME | restaurant_billing |
| DB_SSL_CA | certs/isrgrootx1.pem or absolute CA path |
| DEMO_EMAIL, DEMO_PASSWORD | A separate demo account. Use a valid email and a nonempty ASCII password compatible with HTTP Basic. |
| FRONTEND_URL | Exact React origin such as http://localhost:5173 |
| APP_NAME, APP_ENV | Optional project name and environment label |

Run these commands on a fresh database using this archive's migrations.

```powershell
python -m scripts.test_db_connection
python -m alembic upgrade head
python -m scripts.seed_demo
python -m scripts.check_schema
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

The seed creates five categories, twenty items, ten tables and one restaurant settings row. It skips existing entries by name or identifier. Run it sequentially. Avoid reseeding renamed demo records.

## Try a transaction

Open http://127.0.0.1:8000/docs and click **Authorize**. Use the demo email and password. The login endpoint validates the same credentials and returns success, message and email. It creates no session and issues no token. Business requests use HTTP Basic each time. Use HTTPS outside localhost. The client must clear credentials on logout and avoid persisting them in browser storage or embedding them in a frontend build.

Paths below start with `/api/v1`. For writes use JSON. Each step persists real demo records in the configured database.

1. GET /menu-items?available_only=true and GET /tables. Choose an available item and an active, available table. Substitute their IDs in the example.
2. POST /orders with `{"order_type":"dine_in","table_id":1,"items":[{"menu_item_id":1,"quantity":2}]}`. For takeaway use `"order_type":"takeaway"` and omit table_id.
3. POST /orders/{order_id}/place. PUT /orders/{order_id} replaces all items and notes before invoicing. POST /orders/{order_id}/cancel releases a table before billing.
4. POST /orders/{order_id}/preview with `{"discount_amount":"0.00"}`. Issue the bill at POST /orders/{order_id}/invoice with the same body. The server recalculates all amounts, then locks the order.
5. POST /invoices/{invoice_id}/pay with `{"payment_method":"cash","amount":"522.90"}`. Replace the amount with the returned grand_total. Options are cash, card and upi. Use dummy references only. Payment completes the order and releases the table.
6. GET /invoices/{invoice_id}/receipt returns printable HTML. GET /dashboard, /reports/sales and /audit-logs show results. In Swagger, authenticated HTML can be downloaded and opened in a browser for printing.

## API and business rules

| Endpoints | Purpose |
| --- | --- |
| /auth/login | Validate the static demo account |
| /categories, /menu-items | List, create, replace and disable. Use PUT to re-enable. |
| /tables | List active order IDs, create, update capacity, reserve and disable free tables |
| /orders | List or create. Filter by status, order_type or table_id. |
| /invoices, /payments | Invoice details, printable receipts and payment history |
| /settings | Restaurant identity and tax percentage. Currency is INR. |
| /dashboard, /reports/sales, /audit-logs | Activity, sales by payment date, leading items, tax and payment breakdown |

- Money is returned as two-decimal strings. Totals use Decimal and tax rounds half up to paise after a flat discount. The rate defaults to a configurable demo 5%. Positive totals only. Line names and prices are snapshots. Receipt headers use current restaurant details.
- One full simulated payment per invoice. No refunds, split payments, real payment processing or multi-user roles. API writes run in a single transaction including the audit event. Table claims use a conditional update. Billing and payment lock the order and check invoice state. An invoice has a unique order reference. The payment rule is enforced by the API, so use this API for all writes.
- History lists accept offset and limit (1–200). Report start and end accept YYYY-MM-DD, inclusive, up to 366 days. Timestamps are UTC, with reporting days in India. The default sales window is today.
- GET /health reports process state. GET /ready checks connectivity. GET /openapi.json describes routes and request schemas. The demo has a shared identity. Anyone with the demo credentials can modify demo data. Keep real data out of this application.

## Code and verification

main.py registers middleware and src/routes. Each feature has a main router, thin views, request schemas, and controllers. The shared directory contains authentication, common helpers and SQLAlchemy session management. src/models defines the nine mapped tables. Alembic owns schema changes. Never run create_all against TiDB.

Run `python -m pytest tests -q` from backend. Tests override database sessions with temporary SQLite files. The bundled initial revision test skips when the installer preserved a different local revision history. The test client may emit an HTTPX deprecation warning. Check concurrency on TiDB before relying on it for live transactions.

## Render web service

Use backend as the root directory, Python 3.11 or later, build command `python -m pip install -r requirements.txt` and start command `sh run.sh`. Use /health as the health path. Set the .env.example keys in the service's environment, including the deployed React HTTPS origin for FRONTEND_URL. Add the public CA as a secret file and set DB_SSL_CA to its absolute runtime path. Permit the service's network egress in TiDB Cloud. No migration runs on startup. Keep actual secrets out of Git. Give evaluators only demo login credentials. For real deployment add per-user access control, login throttling, operational monitoring and a reviewed backup policy.
