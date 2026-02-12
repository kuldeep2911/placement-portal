# Vercel Deployment Guide for Frontend

## 1. Prerequisites
- GitHub repository with the frontend code pushed.
- A Vercel account (vercel.com).
- The **Deployment URL** of your deployed Railway Backend (e.g., `https://placement-backend-production.up.railway.app`).

## 2. Deploy to Vercel
1.  **Login to Vercel** and click **"Add New..."** > **"Project"**.
2.  Import your GitHub repository.
3.  **Configure Project:**
    - **Framework Preset:** Next.js (should be auto-detected).
    - **Root Directory:** Edit this and select `frontend` (since your app is in a subfolder).
4.  **Environment Variables:**
    - Click **"Environment Variables"** to expand the section.
    - Add the following variable:
      - **Name:** `BACKEND_URL`
      - **Value:** Your Railway Backend URL (without trailing slash, e.g., `https://your-backend.up.railway.app`).
        - *Crucial:* Do NOT add a trailing slash `/` at the end.
        - *Crucial:* Ensure it starts with `https://`.
5.  Click **"Deploy"**.

## 3. Verify Deployment
1.  Once deployed, visit your Vercel URL.
2.  Try logging in.
    - If you get a "Network Error" or 404, check the Network tab in Developer Tools.
    - Ensure requests to `/api/...` are being rewritten to your Backend URL.
    - You can verify this by checking if the Vercel logs show the rewrite working (though Vercel logs are mainly for functions).
    - **Common Issue:** If your backend logs show "Method Not Allowed" or CORS errors, ensure your Backend's `CORS_ORIGINS` variable includes your new **Vercel Domain** (e.g., `https://placement-portal.vercel.app`).

## 4. Post-Deployment Steps (Update Backend)
**Important:** After your frontend is live, you must tell your backend to allow requests from this new domain.

1.  Copy your new Vercel domain (e.g., `https://placement-portal-xyz.vercel.app`).
2.  Go to **Railway** > **Backend Service** > **Variables**.
3.  Update `CORS_ORIGINS`.
    - It's a JSON list. Add your new domain to it.
    - Example: `["http://localhost:3000", "https://placement-portal-xyz.vercel.app"]`
4.  Adding the variable will trigger a backend redeploy. Wait for it to finish.
5.  Now your Frontend can talk to your Backend!
