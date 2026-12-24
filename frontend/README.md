# Basil · Restaurant billing frontend

React 19 and TypeScript single-page application for the Restaurant Billing System FastAPI backend. The UI uses Tailwind v4, local Radix and shadcn-style components, Lucide, TanStack Query, Axios, React Hook Form, Zod and Recharts. SVG artwork and fonts are served locally.

## Existing Windows project

Keep FastAPI running. Stop Vite and save your work. With the ZIP still in Downloads, run in a second PowerShell terminal.

```powershell
Set-Location "$HOME\OneDrive\Desktop\Restaurant-Billing-System"
.\backend\resbill_env\Scripts\python.exe "$HOME\Downloads\restaurant-billing-frontend.zip"
```

Use the Python interpreter already in the backend environment to launch the ZIP. The installer uses npm to install the locked dependencies and run the production build in a temporary directory before replacing the frontend source. It moves the previous src, public, node_modules, dist and matching project configuration into a timestamped basil-backup folder beside the project. It keeps local .env files, existing .gitignore, backend and Git history intact. The previous Vite starter and its old ESLint and TypeScript project files are retired into the backup. This app uses one tsconfig.json. To preview the build without replacing files, append --check-only. To skip starting Vite, append --install-only.

Once Vite is ready, open http://localhost:5173/ and use your backend DEMO_EMAIL and DEMO_PASSWORD. A page refresh signs you out. Keep the backup until you have verified the frontend. To roll back, stop Vite, move the installed source and config files to a safe location, then restore the matching originals from the backup.

## Restart or fresh checkout

Use Node 22.24 or a compatible newer version. From frontend run `npm ci` on a fresh checkout and `npm run dev` to start. Use `npm run check` for TypeScript and `npm run build` for a production bundle in dist. Start FastAPI separately from backend with `.\resbill_env\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000`.

The default API is http://127.0.0.1:8000/api/v1. Only set VITE_API_BASE_URL in frontend/.env if you need a different API. Use a trusted backend address including /api/v1 and restart Vite after edits. FastAPI FRONTEND_URL must match http://localhost:5173 without a path. Never place passwords in Vite configuration. Sign-in validates the demo account and sends HTTP Basic on subsequent requests. Credentials stay in JavaScript memory for this tab. No JWT, cookies or persistent browser storage are used for login. This is a shared-account demo. Only use dummy data.

## Try the workflow

1. Sign in and check the dashboard and seeded menu. A zero sales total is expected before the first payment.
2. Choose New order. For dine-in, select a free table. For takeaway, skip the table. Add dishes and optional instructions.
3. Save & review creates a real draft. Place order confirms it. Edit or cancel before issuing a bill. Save the draft before leaving the POS to avoid losing unsaved items.
4. Enter a flat discount in INR and choose Preview bill. The API calculates tax and totals. Issue invoice locks the order. Record a simulated cash, UPI or card payment for the exact total. No money moves.
5. Print receipt opens a new tab. Allow pop-ups for the app. Check that the table is free again and that the payment appears in Sales reports. Export daily revenue as CSV. Records persist in your configured database.
6. Menu, category, table and settings edits also persist. Uncheck availability or active status to hide an entry. Reserve or release a free table in its edit form. Use the refresh icon to pull fresh data.

## Implementation

- src/api contains API types, credential handling, HTTP errors, query caching and printing. src/features holds login, insights, POS, order history, checkout and management workflows.
- src/components provides reusable UI, dialogs, the brand and dish illustrations. Menu artwork is illustrative. Prices, dishes, table state, bills, settings and reports come from the API.
- The server determines final totals and rejects duplicate or mismatched payments. After a timeout check Orders or Invoices before repeating a write. Select demo ASCII credentials for HTTP Basic compatibility.
- Dashboard reporting dates use Indian Standard Time. Date ranges are inclusive. Reports support up to 366 days.

## Render

Use a static site with root directory frontend, build command `npm ci && npm run build`, publish directory dist. Set VITE_API_BASE_URL to the HTTPS API address ending in /api/v1 at build time. Rewrite /* to /index.html for React Router. Set FRONTEND_URL on the backend to the deployed frontend HTTPS origin. Redeploy after changing environment settings. Use /login as the evaluator login path. Share the demo login separately from source code. Keep the TiDB account private.
