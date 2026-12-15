# HostelFit AI — Cloud Deployment Guide

## 1. Database & Auth (Supabase)
1. Create a Supabase project and run the SQL scripts listed in [`docs/DATABASE.md`](./DATABASE.md).
2. Enable **Email** and **Google** providers under **Authentication → Providers**.
3. Create a private Storage bucket `mess-and-timetables` for uploaded menu/timetable files.

## 2. Backend (AWS App Runner via Docker)
1. Build and push `backend/Dockerfile` to Amazon ECR (or connect your GitHub repo to AWS App Runner using `backend/Dockerfile`).
2. Set port `8080` and health check path `/actuator/health`.
3. Configure environment variables from `backend/.env.example`:
   - `SUPABASE_URL`, `SUPABASE_JWKS_URL`, `SUPABASE_DB_URL`, `SUPABASE_DB_USERNAME`, `SUPABASE_DB_PASSWORD`
   - `OPENAI_API_KEY`, `OPENAI_MODEL=gpt-4o-mini`, `OPENAI_EMBEDDING_MODEL=text-embedding-3-small`
   - `CORS_ALLOWED_ORIGINS=https://your-app.vercel.app`

## 3. Frontend (Vercel)
1. Import the repository into Vercel (framework: **Next.js**).
2. Set public environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_API_BASE_URL=https://your-app-runner-url.awsapprunner.com`
3. Deploy and verify `https://your-app.vercel.app` against the App Runner `/actuator/health` and `/api/v1/ai/chat` endpoints.
