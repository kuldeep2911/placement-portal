# Railway Deployment Guide for Helper Backend

## 1. Prerequisites
- GitHub repository with the backend code pushed.
- A Railway account (railway.app).
- A Supabase project (for Database & Storage).

## 2. Prepare Railway
1. **Login to Railway** and click **"New Project"**.
2. Select **"Deploy from GitHub repo"**.
3. Choose your repository.
4. Click **"Add Variables"** (don't deploy yet if possible, or let it fail first).

## 3. Environment Variables
Configure the following variables in Railway > Settings > Variables:

| Variable | Value / Notes |
|----------|---------------|
| `PORT` | Railway sets this automatically (usually matches our default 8000 or arbitrary). Our Dockerfile uses `${PORT:-8000}`. |
| `DATABASE_URL_OVERRIDE` | **Crucial:** Get `Connection String (URI)` from Supabase > Settings > Database. <br>Format: `postgresql://postgres:[PASSWORD]@[HOST]:[PORT]/postgres`. <br>**Note:** You might need to change `postgresql://` to `postgresql+asyncpg://` for SQLAlchemy async support. |
| `SECRET_KEY` | Generate a secure random string (e.g. `openssl rand -hex 32`). |
| `DEBUG` | `False` |
| `CORS_ORIGINS` | JSON list of allowed origins. e.g. `["https://your-frontend.vercel.app"]` |
| `SUPABASE_URL` | From Supabase > Settings > API. |
| `SUPABASE_KEY` | From Supabase > Settings > API (anon/public or service_role). |
| `SMTP_USER` | Your email for sending notifications. |
| `SMTP_PASSWORD` | App password (not login password). |

## 4. Deploy
1. Railway detects the `Dockerfile` in `backend/` automatically if you set the **Root Directory** to `/backend` in Railway Settings > General. 
   - **Important:** If your repo root has the `docker-compose.yml` but the app is in `backend/`, tell Railway to use `backend` as the root directory for the service.
2. If it doesn't auto-deploy, click "Deploy".

## 5. Health Check
1. Go to **Settings > Service**.
2. Set **Healthcheck Path** to `/health`.
3. Railway will now verify deployment success by pinging this endpoint.

## 6. Verification
After deployment, go to the Service URL provided by Railway (e.g., `https://backend-production.up.railway.app`).

1. **Check Health:**
   ```bash
   curl https://your-app.up.railway.app/health
   # Expected: {"status": "ok", "version": "..."}
   ```
2. **Check Logs:**
   Go to the "Deployments" tab and view logs. Look for "Application startup complete".

## 7. Troubleshooting
- **Build Fails:** Check `backend/requirements.txt`. Ensure all packages are compatible with Linux (`python-3.11-slim`).
- **Database Connection Fail:**
  - Verify `DATABASE_URL_OVERRIDE` has the correct password.
  - Ensure `postgresql+asyncpg://` prefix is used if `config.py` logic expects it (our code handles `postgresql+asyncpg` construction if you use standard params, but for `DATABASE_URL_OVERRIDE` pass the full async URI).
- **CORS Error:** Check `CORS_ORIGINS` env var matches your frontend URL exactly.
