# Hemocare Management System

A calm, patient-first health app for medical telemetry, AI diagnostic analysis, prescription medicines, and specialist consultations.

## Stack

- **Frontend:** React + Vite + Tailwind CSS + Lucide Icons
- **Backend:** Express + TypeScript + Prisma ORM + node-cron
- **Database:** PostgreSQL (production / Neon), SQLite (local dev)

---

## Features

- **Diagnostic Telemetry:** Upload CBC & lab test slips with automated parameter extraction & AI synopsis.
- **Physician Appointments:** Book virtual or clinic appointments with specialist hematologists.
- **Medicine Catalog & Orders:** Order prescription medicines and track doorstep cold-chain dispatch (*Placed → Packed → Out for Delivery → Delivered*).
- **Blood Donation Camps:** Locate and register for community blood donation drives in Pune and nearby districts.
- **AI Health Assistant:** 24/7 intelligent symptom and nutrition guidance.
- **Health Passport:** Live Body Mass Index (BMI) computation and clinical vitals management.

---

## Local Dev

### Prerequisites
- Node.js (v18+)
- npm

### 1. Install Dependencies
```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Environment Variables
Create `.env` in `server/`:
```env
DATABASE_URL="postgresql://user:pass@host:5432/hemocare"
JWT_SECRET="your-jwt-secret"
PORT=5000
CLIENT_URL="http://localhost:5173"
```

Create `.env` in `client/`:
```env
VITE_API_URL="http://localhost:5000"
```

### 3. Database Initialization & Seed
```bash
cd server
npx prisma generate
npm run prisma:seed
```

### 4. Start Development Servers
```bash
# Backend Server (Port 5000)
cd server
npm run dev

# Frontend Client (Port 5173)
cd client
npm run dev
```

---

## Deploy

For complete step-by-step production deployment instructions, refer to [DEPLOY.md](file:///d:/Dev_apps/DEV_D/hemocare/DEPLOY.md):
- **Frontend:** Deployed to [Vercel](https://vercel.com)
- **Backend:** Deployed to [Render](https://render.com)
- **Database:** Serverless PostgreSQL on [Neon](https://neon.tech)
