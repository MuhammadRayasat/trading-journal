# Ledger Line — Trading Journal

A full-stack, multi-user trading journal. Next.js 14 (App Router) frontend + API routes,
Google Sheets as the database, JWT session auth with bcrypt password hashing.

## 1. Local setup

```bash
npm install
cp .env.example .env.local
```

For a quick look without any Google setup, set in `.env.local`:

```
DB_PROVIDER=memory
AUTH_SECRET=<run: openssl rand -base64 32>
```

Then `npm run dev` and open http://localhost:3000. Data resets whenever the server restarts —
this mode exists purely for trying the app out.

## 2. Connect your Google Sheet (production database)

1. Go to [console.cloud.google.com](https://console.cloud.google.com) → create a project (or use an existing one).
2. **APIs & Services → Library** → enable the **Google Sheets API**.
3. **APIs & Services → Credentials → Create Credentials → Service Account.** Give it any name.
4. Open the new service account → **Keys → Add Key → Create new key → JSON**. A file downloads.
5. From that JSON file, copy:
   - `client_email` → `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `private_key` → `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` (keep it wrapped in quotes, keep the `\n` sequences as-is)
6. Create a blank Google Sheet at [sheets.google.com](https://sheets.google.com).
7. Click **Share** on that sheet and share it with the `client_email` address from step 5, as **Editor**.
8. Copy the Sheet ID from its URL — the long string between `/d/` and `/edit`:
   `https://docs.google.com/spreadsheets/d/`**`THIS_PART`**`/edit` → `GOOGLE_SHEET_ID`
9. Set `DB_PROVIDER=sheets` in your environment.

The app creates the `Users`, `Trades`, `Accounts`, `Strategies`, and `Settings` tabs (with header
rows) automatically the first time it reads or writes — you don't need to create them by hand.

**Note on scale:** the Sheets API is fine for personal or small-team use, but every read scans the
whole tab, so it will get slower into the tens of thousands of rows. `lib/db/types.ts` defines a
`DbAdapter` interface — to move to Postgres/Supabase later, implement that interface in a new file
(e.g. `lib/db/postgres.ts`) and swap it in `lib/db/index.ts`. Nothing in `/app` or `/components`
needs to change.

## 3. Email delivery for password resets (optional but recommended)

Right now, "forgot password" doesn't send an email — no email provider is configured. Instead the
API returns the reset link directly, and the UI displays it on-screen so the flow is fully testable.
To wire up real email delivery:

1. Sign up for an email API (e.g. [Resend](https://resend.com), Postmark, or AWS SES).
2. In `app/api/auth/forgot-password/route.ts`, replace the `TODO` block with a call to your
   provider, sending `resetUrl` to `user.email`.
3. Set `EMAIL_DELIVERY_CONFIGURED=true` in your environment so the API stops returning the link
   in the response.

## 4. Deploying to Vercel

**Option A — via GitHub (recommended):**
1. Push this project to a new GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new), import that repository.
3. Vercel auto-detects Next.js — no build settings to change.
4. Before the first deploy, add these Environment Variables in the Vercel project settings
   (Settings → Environment Variables), for both "Production" and "Preview":
   - `AUTH_SECRET`
   - `DB_PROVIDER=sheets`
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` (paste it including the surrounding quotes and `\n`s)
   - `GOOGLE_SHEET_ID`
5. Click **Deploy**.

**Option B — via CLI:**
```bash
npm i -g vercel
vercel login
vercel            # first deploy, follow the prompts
vercel env add AUTH_SECRET
vercel env add DB_PROVIDER
vercel env add GOOGLE_SERVICE_ACCOUNT_EMAIL
vercel env add GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY
vercel env add GOOGLE_SHEET_ID
vercel --prod     # deploy to production once env vars are set
```

After deploying, sign up for an account in the live app — it creates a "Demo Account" trading
account and default settings for you automatically.

## 5. Project structure

```
app/
  (app)/            protected pages: dashboard, trades, analytics, calendar, risk-calculator, accounts, settings
  api/               all backend routes (auth, trades, accounts, strategies, settings, export, backup)
  login, signup, forgot-password, reset-password/   public auth pages
lib/
  db/                DbAdapter interface + Google Sheets adapter + in-memory adapter
  auth/              JWT sessions, password hashing, reset tokens
  utils/             P&L/risk math, zod validation, CSV parsing
components/
  ui/                shared primitives (Button, Card, Modal, Input…)
  charts/            recharts-based equity curve, P&L bars, win/loss pie, breakdown bars
  trades/            trade form + chart screenshot input
  layout/             responsive sidebar/topbar app shell
middleware.ts        redirects unauthenticated users away from protected routes (and vice versa)
```

## 6. Security notes

- Passwords are hashed with bcrypt (12 rounds), never stored or sent in plaintext.
- Sessions are signed JWTs in an httpOnly, sameSite cookie — not readable by frontend JS.
- Every API route re-derives `userId` from the verified session and filters all database
  reads/writes by it — there's no code path where one user can request another's data.
- Google service account credentials are only ever read from environment variables on the server;
  they're never sent to the browser.
- Chart screenshots are stored as compressed data URLs (uploaded images) or plain URLs — no
  external storage credentials required, but very large images will be rejected client-side rather
  than silently failing.
