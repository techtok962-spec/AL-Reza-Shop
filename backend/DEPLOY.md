Deploying to Supabase + Railway (recommended)

Overview
- This repo now supports Postgres via the DATABASE_URL env var. When DATABASE_URL is set, the backend uses `pg` and will initialize Postgres tables.
- A migration script `migrate_sqlite_to_postgres.js` copies existing rows from `backend/db.sqlite` into Postgres.

Quick checklist
1. Create a Supabase project (free tier) and note the Postgres connection string (DATABASE_URL).
2. Install `pg` locally in the backend: `npm install pg` from the `backend` folder.
3. Run the migration to copy local SQLite data to Supabase:
   - PowerShell example:
     $env:DATABASE_URL = "<your-supabase-postgres-connection-string>"
     node backend/migrate_sqlite_to_postgres.js
4. Deploy backend to Railway (or another Node host):
   - Push repo to GitHub.
   - Create a new service on Railway and link the GitHub repo.
   - Set environment variables in Railway: DATABASE_URL (Supabase connection), JWT_SECRET (any strong secret), VITE_API_BASE (optional for builds).
   - Set the start command to: `node backend/index.js`
5. Deploy frontend to Vercel:
   - Connect the GitHub repo to Vercel.
   - Set environment variable `VITE_API_BASE` to your backend public URL (Railway domain).
   - Configure build command if needed: `npm run build` and output `dist`.

Local testing (PowerShell)
# install backend deps
cd 'c:\Users\Vivid Footwear\Desktop\website\backend'
npm install pg

# migrate data to Postgres (one-liner example)
$env:DATABASE_URL = "<your-supabase-postgres-connection-string>"; node migrate_sqlite_to_postgres.js

# run backend locally using Postgres
$env:DATABASE_URL = "<your-supabase-postgres-connection-string>"; node index.js

# in another shell, run frontend dev
cd 'c:\Users\Vivid Footwear\Desktop\website\frontend'
npm install
npm run dev

Notes & recommendations
- Keep a copy of your SQLite db (`backend/db.sqlite`) as a backup before migration.
- For small shops, Supabase free tier + Vercel for the frontend + Railway for the Node service is a reliable and low-cost setup.
- If you prefer serverless (Vercel Functions) instead of Railway, I can refactor the backend into serverless API routes.

If you'd like, I can:
- Run the migration here (I can't access your Supabase account, but I can prepare & test scripts locally).
- Create a small Dockerfile/Procfile if you prefer deploying with Docker or to Fly.io.
