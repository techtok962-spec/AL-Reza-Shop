Al Reza — Organic Food Website (Express + SQLite + React/Vite)

This repo contains a minimal fullstack example: an Express backend using SQLite to store product data and an admin user, and a React frontend (Vite) with a public product listing and an admin panel for CRUD.

Quick features
- SQLite database (file-based) with a products table and a seeded admin user
- Express REST API: /api/products (GET/POST/PUT/DELETE), /api/auth/login (POST)
- React frontend with public store page and admin panel (login + CRUD)

Setup (Windows PowerShell)
1) Install Node.js (>=16)
2) From repo root, install backend deps and start server:

    cd backend; npm install; npm run dev

3) In a new terminal, install frontend deps and start dev server:

    cd frontend; npm install; npm run dev

Backend runs on http://localhost:4000 and frontend on http://localhost:5173 by default.

Admin login
- Default admin email: admin@local
- Default admin password: password123

Notes & next steps
- This is a minimal scaffold. For production: enable HTTPS, use a real DB (Postgres), stronger auth, CSRF protection, and input validation.
- You can add image uploads (S3), pagination, & product categories.

Files of interest
- backend/: Express API and SQLite initialization
- frontend/: Vite + React app

If you want, I can now: run a quick syntax check or add Dockerfiles and a simple CI workflow. Which would you like next?