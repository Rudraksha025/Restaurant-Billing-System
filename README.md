# Basil POS

Basil is a single-restaurant billing application for dine-in and takeaway orders. Staff can manage a menu, track occupied tables, issue invoices, record simulated payments and review daily sales in INR.

## Try a complete sale

1. Sign in with the demo account. Open **Point of sale** and select **Dine-in** with a free table, or **Takeaway** without a table.
2. Add dishes, adjust quantities and select **Save & review**. A dine-in draft occupies its table.
3. Select **Place order**, enter a flat discount in rupees and choose **Preview bill**. Review the amount before selecting **Issue invoice**. Issuing the invoice locks the order.
4. Record the full amount using cash, card or UPI. The payment completes the order and releases its table. Select **Print receipt** to print or save a PDF through the browser.
5. Check **Dashboard** for today's figures and **Sales reports** for a date range or daily CSV export. Reporting days follow Indian Standard Time.

The demo records transactions in the configured database. No money moves. Use only sample data and dummy payment references.

## Architecture

| Layer | Implementation |
| --- | --- |
| Web app | React, TypeScript, Vite, Tailwind CSS, Radix UI and Recharts |
| API client | Axios and TanStack Query |
| API | Python, FastAPI and Pydantic |
| Persistence | SQLAlchemy, PyMySQL, Alembic and TiDB Cloud |
| Tests | pytest, FastAPI TestClient and temporary SQLite databases |

The browser sends requests to FastAPI under `/api/v1`. Feature views validate requests and call controllers. Controllers coordinate database updates through shared SQLAlchemy sessions. The browser has no database credentials.

- [Frontend](frontend/) contains the screens in `src/features`, reusable components in `src/components` and HTTP integration in `src/api`.
- [Backend](backend/) contains the FastAPI entry point, feature modules in `src/routes`, models in `src/models`, shared database utilities and versioned migrations.
- The nine application tables cover categories, menu items, restaurant tables, orders, order items, invoices, payments, restaurant settings and audit logs.

### Billing rules

- Order lines retain the item name and unit price at the time of ordering. Menu price changes leave previous bills intact.
- FastAPI calculates the subtotal, subtracts the discount and applies the configured tax rate to the remainder. Tax rounds half up to two decimal places. The default 5% rate is illustrative.
- One invoice is allowed per order. A payment must match the full invoice total. The backend checks the invoice state and records the payment, table release and order completion in one transaction.
- Draft and placed orders can be cancelled before invoicing. The demo does not support refunds or split payments.

## Local setup on Windows

Use Python 3.11, Node.js 22.24 or a compatible newer release, npm and a TiDB Cloud database. Start both terminals at the repository root. The setup below assumes a fresh checkout.

### 1. Configure the backend

```powershell
Set-Location backend
py -3.11 -m venv resbill_env
.\resbill_env\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
New-Item -ItemType Directory -Force certs
```

Create an empty database named `restaurant_billing` in TiDB Cloud. Allow the development machine to connect. Download the CA certificate from the cluster connection dialog and place it at `backend/certs/isrgrootx1.pem`, or adjust `DB_SSL_CA` to the actual certificate path.

Edit `backend/.env` locally.

| Variables | Values |
| --- | --- |
| DEMO_EMAIL, DEMO_PASSWORD | A dedicated demo email and ASCII password, separate from the database account |
| DB_HOST, DB_PORT, DB_USER, DB_PASSWORD | Connection details from TiDB Cloud, including the complete username |
| DB_NAME | restaurant_billing |
| DB_SSL_CA | certs/isrgrootx1.pem or an absolute path |
| FRONTEND_URL | http://localhost:5173 |

For a fresh database, run the connection check, apply migrations and seed the menu, ten tables and restaurant settings.

```powershell
python -m scripts.test_db_connection
python -m alembic upgrade head
python -m scripts.seed_demo
```

For an existing installation, keep its original migration history and environment files. Check the current revision before applying any outstanding migrations. Start the API from the backend directory.

```powershell
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Open [Swagger UI](http://127.0.0.1:8000/docs). Use **Authorize** with the demo email as the username. The public [health check](http://127.0.0.1:8000/health) checks the process and [readiness check](http://127.0.0.1:8000/ready) queries the database.

### 2. Start the frontend

In the second terminal, run the following commands.

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open [Basil POS](http://localhost:5173/login). The default API URL is `http://127.0.0.1:8000/api/v1`. To change it, set `VITE_API_BASE_URL` in `frontend/.env` and restart Vite.

## Verification

From the backend directory with the virtual environment active, run `python -m pytest tests -q`. The workflow tests use temporary SQLite databases. Test TiDB connectivity separately with `python -m scripts.test_db_connection`.

From the frontend directory, run `npm run build` to check TypeScript and generate the production bundle in `dist`.

## Render deployment

Use two services from this repository.

| Setting | Frontend | Backend |
| --- | --- | --- |
| Service | Static site | Web service |
| Root directory | frontend | backend |
| Build command | npm ci && npm run build | python -m pip install -r requirements.txt |
| Publish directory or start command | dist | sh run.sh |

Set the frontend build variable `VITE_API_BASE_URL` to the public HTTPS backend origin followed by `/api/v1`. Rewrite `/*` to `/index.html` so direct links work. Set backend `FRONTEND_URL` to the exact public frontend origin. Configure the remaining backend variables and provide the CA file using its deployed path. Allow the backend to reach TiDB. Verify the deployed login, dashboard and a complete demo checkout.

## Demo access and limitations

The shared account uses static backend environment credentials. The login endpoint validates them and protected requests use HTTP Basic. The browser keeps credentials in memory and requires another sign-in after refresh. Use HTTPS outside localhost. Anyone with the demo account can edit the shared data.

Keep credentials, local environment files and database connection details out of Git. Share evaluator credentials separately. This proof of concept has no per-user roles, real payment gateway or production tax compliance controls.


Please find the application links and demo login credentials below:

Application URL:  https://basil-pos-frontend.onrender.com/

Login URL:  https://basil-pos-frontend.onrender.com/

Email: admin@restaurant.demo

Password: admin123

GitHub Repository: https://github.com/Rudraksha025/Restaurant-Billing-System

Backend API Documentation: https://basil-pos-backend.onrender.com/docs