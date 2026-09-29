# Hemocare Management System — Production Deployment Guide

This guide walks through deploying **Hemocare Management System** to production using **Neon** (PostgreSQL Database), **Render** (Node.js / Express API), and **Vercel** (React Frontend).

---

## 1. Push to GitHub

Initialize and push your repository to GitHub:

```bash
# 1. Initialize git (if not already done)
cd D:\Dev_apps\DEV_D\hemocare
git init

# 2. Add all files (secrets are excluded by .gitignore)
git add .

# 3. Create your initial commit
git commit -m "feat: complete Hemocare Management System with deploy configuration"

# 4. Link to your new GitHub repository and push
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/hemocare.git
git branch -M main
git push -u origin main
```

---

## 2. Create Neon Serverless PostgreSQL Database

1. Sign in to [Neon Console](https://console.neon.tech).
2. Click **New Project** and name it `hemocare-db`.
3. Select your preferred region (e.g. AWS US East / Asia).
4. Once created, copy the **Connection String** (Pooled or Direct connection):
   ```text
   postgresql://hemocare_owner:password@ep-xyz.us-east-2.aws.neon.tech/hemocare?sslmode=require
   ```
5. Keep this `DATABASE_URL` ready for the backend deployment.

---

## 3. Deploy Backend API on Render

### Option A: Using Blueprint (`render.yaml`)
1. In [Render Dashboard](https://dashboard.render.com), click **New +** → **Blueprint**.
2. Connect your `hemocare` GitHub repository.
3. Render will detect `render.yaml` and configure the `hemocare-api` web service automatically.
4. Set the environment variables when prompted:
   - `DATABASE_URL`: *(Your Neon PostgreSQL connection string)*
   - `JWT_SECRET`: *(A secure random string, e.g. `openssl rand -base64 32`)*
   - `CLIENT_URL`: *(Your Vercel domain or `https://hemocare.vercel.app`)*
5. Click **Apply**.

### Option B: Manual Web Service Creation
1. Click **New +** → **Web Service**.
2. Select your repository.
3. Configure the service settings:
   - **Name:** `hemocare-api`
   - **Root Directory:** `server`
   - **Environment:** `Node`
   - **Build Command:** `npm install && npm run build && npx prisma migrate deploy`
   - **Start Command:** `npm start`
4. Under **Environment Variables**, add:
   - `DATABASE_URL` = `postgresql://...`
   - `JWT_SECRET` = `your-secure-jwt-secret`
   - `CLIENT_URL` = `https://your-app.vercel.app`
   - `PORT` = `5000`
5. Click **Deploy Web Service**.
6. Note down your public backend URL (e.g., `https://hemocare-api.onrender.com`).

---

## 4. Deploy Frontend Client on Vercel

1. Log in to [Vercel Dashboard](https://vercel.com/dashboard).
2. Click **Add New...** → **Project**.
3. Import your `hemocare` GitHub repository.
4. In the Project Configuration:
   - **Framework Preset:** `Vite`
   - **Root Directory:** Click Edit and select `client`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. Under **Environment Variables**, add:
   - **Key:** `VITE_API_URL`
   - **Value:** `https://hemocare-api.onrender.com` *(your Render API service URL)*
6. Click **Deploy**.
7. Once deployment finishes, update the `CLIENT_URL` in your Render service settings with your live Vercel domain URL if necessary.

---

## 5. First-Time Database Migration & Seed

The Render build command runs `npx prisma migrate deploy` automatically on each build.

To seed the initial 10 medicines, 3 Pune camps, and clinical specialist profiles to your production database, you can run the seed script once:

### Via Render Shell
1. Open your `hemocare-api` service in Render.
2. Click the **Shell** tab.
3. Run:
   ```bash
   npm run prisma:seed
   ```

### Or Locally Against Neon Database
```bash
cd server
$env:DATABASE_URL="postgresql://hemocare_owner:password@ep-xyz.us-east-2.aws.neon.tech/hemocare?sslmode=require"
npm run prisma:seed
```

---

## 6. Verification Checklist

- [x] Backend health check responds: `https://your-api.onrender.com/health` returns `{"status":"ok"}`
- [x] Frontend opens smoothly on Vercel: `https://your-app.vercel.app`
- [x] Patient login & registration works seamlessly
- [x] Diagnostic report upload, medicine ordering, doctor meetings, camps, and AI chatbot are active in production
