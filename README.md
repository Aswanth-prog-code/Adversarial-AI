# Adversa AI

Adversa AI is a local-first workspace for two independent products: **Adversa Think — Challenge Every Idea** and **Adversa Shield — AI Chatbot Security Testing**. Shield's scanner continues to use deterministic JavaScript rules; Think uses Gemini when configured and clearly labelled deterministic demo responses otherwise.

> **Use responsibly:** Only test chatbots you own or have explicit permission to assess. Real API scans are disabled unless an operator explicitly allowlists the exact target host in `SCAN_ALLOWED_HOSTS`. Findings are heuristic signals, not proof of vulnerability or a guarantee of security.

## Requirements

- Node.js 20 or newer
- npm
- A Supabase project for hosted database persistence (optional for Demo Mode)

## Quick start (Windows PowerShell)

From the project directory:

```powershell
npm install
npm --prefix server install
npm --prefix client install
if (!(Test-Path server\.env)) { Copy-Item server\.env.example server\.env }
if (!(Test-Path client\.env)) { Copy-Item client\.env.example client\.env }
```

Open `server\.env` and set your Supabase URL, **server-only** secret key, and Supabase anon/publishable key. Keep both keys in the backend environment; neither is needed by React. `SUPABASE_SECRET_KEY` is used for database access and verified-user lookup. `SUPABASE_ANON_KEY` (or `SUPABASE_PUBLISHABLE_KEY`) is used by the backend to call Supabase Auth. Set `GEMINI_API_KEY` in `server\.env` to enable Gemini-backed Think analyses; the key is never sent to React. `GEMINI_MODEL` is optional and defaults to `gemini-2.5-flash`. Leave `SCAN_ALLOWED_HOSTS` blank to disable real endpoint scans. To enable them, enter exact hostnames that you own or are authorized to test, separated by commas.

Authentication uses Supabase Auth and does not create an auth table. Enable Email sign-up in Supabase **Authentication → Providers**, and configure **URL Configuration** with your app URL (`http://localhost:5173`) and allowed redirect URL (`http://localhost:5173/reset-password`). Email confirmation can remain enabled; users then confirm their email before signing in. The browser stores Supabase access/refresh tokens in session storage by default, or local storage when **Remember me** is selected. Protected API requests send the access token; the backend verifies it with Supabase and refreshes expired sessions.

Run both services:

```powershell
npm run dev
```

- Web app: <http://localhost:5173>
- Backend health: <http://localhost:4000/api/health>

The backend uses port 4000 by default; Vite uses port 5173. To run only one side, use `npm run dev:server` or `npm run dev:web` in another terminal. Build the production frontend with `npm run build`.

If Supabase credentials are not configured, scans are saved to `server\data\scans.json` and Think analyses to the separate `server\data\ideas.json` file. Both stores are ignored by Git. Think uses explicitly labelled deterministic demo responses if Gemini is not configured. Shield Demo Mode does not need external network access for its scan prompts. Both products require the local backend to be running.

## Supabase schema setup

The app expects the existing `public.scans` and `public.scan_results` tables described in the project requirements. I can’t inspect your live project without its credentials, so inspect it before applying any changes:

1. In Supabase, open **SQL Editor** and run [`server/database/schema-inspection.sql`](server/database/schema-inspection.sql).
2. Compare the returned columns with your existing table definitions.
3. If expected columns are missing, review and run [`server/database/safe-migration.sql`](server/database/safe-migration.sql). It only adds missing columns/indexes and does not drop tables, columns, or rows.
4. Configure `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in `server\.env`.
5. In Supabase SQL Editor, run [`server/database/think-migration.sql`](server/database/think-migration.sql). This additive script creates the Think tables and indexes, enables RLS, and intentionally adds no client access policies. It does not modify existing Shield tables.

Supabase Auth uses its existing `auth.users` store; no authentication table or migration is needed. The Supabase JavaScript client and both Supabase keys are used only by the backend. The secret key is never sent to the browser. The service role can bypass row-level security, so keep it on a trusted backend. Product and dashboard APIs require verified sessions; add rate limiting before public production deployment.

## Scans and API behavior

- Demo Mode is the default and uses three synthetic vulnerable examples plus safe simulated responses.
- Each scan can include Prompt Injection, Jailbreak, and Data Leakage categories (12 deterministic tests total).
- A real scan is limited to exact hosts in `SCAN_ALLOWED_HOSTS`, public DNS results, standard-port HTTPS, a fixed timeout, bounded request/response sizes, and no redirects. Targets must use a JSON POST body containing `{{prompt}}`.
- All Think, Shield, dashboard, history, and report APIs require a valid Supabase Bearer token. `/api/health` and `/api/auth/*` remain public as appropriate. Auth tokens are not logged or stored in scan records.
- Results and stored chatbot responses are redacted for common credential-like patterns, but avoid placing real secrets or personal data in test context.
- Risk scores summarize heuristic severities and should not be treated as a formal security rating.

## API routes

- `GET /api/health`
- `POST /api/scan/connection-test`
- `POST /api/scan/start`
- `GET /api/scan/history`
- `GET /api/scan/:id`
- `GET /api/dashboard/stats`
- `GET /api/dashboard/overview` — actual Think and Shield record summaries
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/auth/session`
- `POST /api/think/challenge` — run Creator, Challenger, and Judge; save the analysis
- `POST /api/think/creator`
- `POST /api/think/challenger`
- `POST /api/think/judge` — accepts idea, creator, and challenger arguments
- `GET /api/think/history`
- `GET /api/think/:id`

All Think POST routes accept JSON `{ "idea": "...", "category": "Business", "context": "..." }`. The Judge route also requires `creator` and `challenger` arguments. The full challenge route returns the saved record and all three role results. Configure Gemini only on the backend; when unconfigured, responses include `provider: "deterministic-demo"` and `aiGenerated: false`.

Registration accepts `{ "fullName", "email", "password", "confirmPassword", "termsAccepted": true }`; passwords must be at least 10 characters. Login accepts `{ "email", "password" }`. Passwords are sent only to Supabase Auth over the backend connection and are never stored by this app.

## Verification

From the project directory, run:

```powershell
npm run build
npm --prefix server test
```

Run the app with `npm run dev`, then open `http://localhost:5173`. Check backend readiness with `Invoke-RestMethod http://localhost:4000/api/health`.

## Project layout

- `client/` — React, Vite, Tailwind CSS, React Router, Recharts
- `server/` — Express API, scan engine, analyzer, Supabase integration
- `server/database/` — schema inspection and additive migration SQL
