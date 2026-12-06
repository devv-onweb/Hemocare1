# Hemocare Management System

Unified patient, donor, doctor, blood bank, and pharmacy healthcare platform built with React + TypeScript (`client/`) and Django (`django_app/`).

## Architecture

- **Frontend (`client/`)**: React 18, TypeScript, Vite, Tailwind CSS, Axios — deployed on Vercel.
- **Backend (`django_app/`)**: Django, REST JWT API (`/api/*`), PostgreSQL (or SQLite locally), email notifications (`api/email_service.py`) — deployed on Render.

## Local Development

### 1. Backend (`django_app/`)
Run the launcher script on Windows:
```bat
Run_Hemocare_Django.bat
```
Or manually:
```bash
cd django_app
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

### 2. Frontend (`client/`)
Copy `client/.env.example` to `client/.env` (or configure `VITE_API_URL`), then run:
```bash
cd client
npm install
npm run dev
```

## Verification & Build

- Frontend build: `npm --prefix client run build`
- Backend check & API tests:
  ```bash
  cd django_app
  python manage.py check
  python test_api_endpoints.py
  ```
