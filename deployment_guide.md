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
| `DATABASE_URL` | **Crucial:** Copy the `Connection String (URI)` directly from Supabase > Settings > Database. <br>Format: `postgresql://postgres:[PASSWORD]@[HOST]:[PORT]/postgres`. <br>**Note:** Our code automatically handles the driver change, so you can just paste the default Supabase URL (starting with `postgresql://` or `postgres://`). |
| `SECRET_KEY` | Generate a secure random string (e.g. `openssl rand -hex 32`). |
| `FRONTEND_URL` | **Important:** Set this to your Vercel URL (e.g., `https://placement-portal.vercel.app`) so email links (activation, resets) point to the right place. |
| `DEBUG` | `False` |
| `CORS_ORIGINS` | JSON list of allowed origins. e.g. `["https://your-frontend.vercel.app"]` |
| `SUPABASE_URL` | From Supabase > Settings > API. |
| `SUPABASE_KEY` | From Supabase > Settings > API (anon/public or service_role). |
| `SMTP_USER` | Your email for sending notifications. |
| `SMTP_PASSWORD` | App password (not login password). |

## 4. Deploy & Add Redis
1. **Connect GitHub:**
   - In Railway, click **"New Project"** > **"Deploy from GitHub repo"**.
   - Select your repo.
   - **Important:** If your backend code is in a subfolder (like `/backend`), go to **Settings > General > Root Directory** and set it to `/backend`.

2. **Add Redis Service:**
   - In the specific project view (graph view), click **"Create"** (or Right Click) > **"Database"** > **"Redis"**.
   - Railway will deploy a Redis instance for you.

3. **Link Redis to Backend:**
   - Click on your **Backend Service** card.
   - Go to **Variables**.
   - Add `REDIS_URL` with value `${{Redis.REDIS_URL}}`.
     - *Note:* Railway might auto-inject `REDIS_URL` if they are in the same project, but setting it explicitly using the reference `${{...}}` ensures it connects to the internal private network.

4. **Deploy:**
   - The backend might have failed initially if variables weren't set.
   - Once all variables (including `DATABASE_URL_OVERRIDE` and `REDIS_URL`) are set, a new deployment should trigger automatically (or click **Redeploy**).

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
