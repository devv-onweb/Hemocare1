# Hemocare Management System (SPPU BE Project)

Full-stack healthcare, blood bank, diagnostic telemetry, pharmacy, and consultation platform built with **React + TypeScript (`client/`)** and **Python Django (`django_app/`)**.

---

## 1. Architecture Overview

```text
React + TypeScript SPA (client/)
        |  Axios + JWT Bearer Token (client/src/api/axiosClient.ts)
        v
Django REST API + ORM (django_app/api/)
        |  Django ORM + Email Service (api/email_service.py)
        v
SQLite3 (Local Dev) / PostgreSQL (Render Production)
```

---

## 2. Project Structure (Frontend vs Backend)

### Frontend — `client/` (React 18 + TypeScript + Vite + Tailwind CSS)
| File / Folder | Responsibility |
| --- | --- |
| `client/src/App.tsx` | Role-based routing (`/patient/*`, `/doctor/*`, `/hospital/*`, `/admin/*`, `/login`, `/staff-login`, `/register`, `/forgot-password`) |
| `client/src/api/axiosClient.ts` | Centralized Axios HTTP client (auto-attaches JWT Bearer token; targets `127.0.0.1:8000` in dev and Render in production) |
| `client/src/context/AuthContext.tsx` | Authentication state, login/register flows, token persistence, profile sync |
| `client/src/pages/PatientLogin.tsx`, `StaffLogin.tsx`, `PatientRegister.tsx`, `ForgotPassword.tsx` | Auth pages for Patient, Doctor, Hospital, and Admin accounts |
| `client/src/pages/patient/*` | Patient Portal: Dashboard, Lab Reports + AI Diagnosis, Doctors & Chat, Meetings, Medicines, Orders, Blood Bank & Donation Registration, Camps, Chatbot, Profile |
| `client/src/pages/doctor/*` | Dedicated Doctor Portal: Clinical Queue (`DoctorDashboard`), Patient Records (`DoctorPatients`), Two-Way Chat (`DoctorChats`), Doctor Profile (`DoctorProfile`) |
| `client/src/pages/hospital/*` | Hospital Portal: Command Center, Blood Requests (Accept/Fulfill/Reject), Doctors Roster, FEFO Inventory, Donors & Camps |
| `client/src/pages/admin/*` | Unified Admin Console: Logged-in Monitor, Registered Hospitals & Users, Network Operations, Backend & ML Telemetry |
| `client/src/components/` | Role layouts (`UserLayout`, `DoctorLayout`, `HospitalLayout`, `AdminLayout`), `Navbar`, `ProtectedRoute`, `ChatbotWidget`, `Logo` |

### Backend — `django_app/` (Python + Django + REST API + SQLite/PostgreSQL)
| File / Folder | Responsibility |
| --- | --- |
| `django_app/hemocare_project/settings.py` | Core Django configuration, CORS, PostgreSQL (`DATABASE_URL`) / SQLite fallback, email & JWT config |
| `django_app/hemocare_project/urls.py` | Root URL router exposing `/api/*`, `/health`, and `/admin/` |
| `django_app/api/urls.py` | REST API route table for all frontend requests |
| `django_app/api/models.py` | Core API models (`DoctorEntity`, `UserPreferredDoctor`, `DoctorChatMessage`, `PatientMeeting`, `Notification`, `PatientReport`, `MedicineOrderRecord`) |
| `django_app/api/jwt_auth.py` | JWT token creation/verification (`HS256`) and `@jwt_required` decorator |
| `django_app/api/views.py` | REST endpoints for Auth, Patient, Doctor, Hospital, Admin, Blood Bank, Pharmacy, Chatbot, Notifications |
| `django_app/api/ml_engine.py` | scikit-learn ML inference (`blood_eligibility_model.pkl` + `symptom_intent_model.pkl`) |
| `django_app/api/report_analyzer.py` | Automated lab report parameter extraction and clinical risk-flag analysis |
| `django_app/api/email_service.py` | Transactional & notification email delivery (Brevo / Resend / Gmail Webhook / SMTP) |
| `django_app/accounts/`, `bloodbank/`, `consultations/`, `pharmacy/`, `telemetry/`, `chatbot/` | Domain ORM models, migrations, and Django Admin registrations |
| `django_app/api/seed_api_data.py` | Unified idempotent demo data seeder (accounts, hospitals, doctors, inventory, camps, medicines) |
| `django_app/test_api_endpoints.py` | Automated 13-endpoint REST API verification suite |

---

## 3. Running Locally (For Demo / Viva)

### Option A: One-Click Windows Launcher
Double-click `Run_Hemocare_Django.bat` (runs migrations, seeds demo data if missing, starts Django on `http://127.0.0.1:8000` and React on `http://localhost:5173`).

### Option B: Two Terminals (Manual)
**Terminal 1 — Backend (`django_app/`)**
```bash
cd django_app
pip install -r requirements.txt
python manage.py migrate
python api/seed_api_data.py
python manage.py runserver 127.0.0.1:8000
```

**Terminal 2 — Frontend (`client/`)**
```bash
cd client
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## 4. Demo Login Credentials

| Role | Email / Username | Password | Portal |
| --- | --- | --- | --- |
| **Patient** | `user@hemocare.org` | `UserPassword123!` | `/patient/dashboard` |
| **Doctor** | `dr.sharma@hemocare.org` | `doctor123` | `/doctor/dashboard` |
| **Hospital** | `hospital@aiims.edu` | `HospitalPassword123!` | `/staff-login` |
| **Admin** | `admin@bloodbank.org` | `AdminPassword123!` | `/staff-login` & `http://127.0.0.1:8000/admin/` |

---

## 5. Key REST API Endpoints (`/api/*`)

- **Auth & Profile:** `POST /api/auth/login`, `POST /api/auth/register-user`, `GET /api/auth/me`, `PUT /api/auth/profile`, `POST /api/auth/change-password`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `POST /api/auth/test-email`
- **Patient Portal:** `GET/POST /api/patient/reports`, `GET /api/patient/doctors`, `POST/GET /api/patient/doctors/<id>/messages`, `GET/POST /api/patient/meetings`, `GET /api/patient/medicines`, `POST /api/patient/medicines/order`, `GET /api/patient/orders`, `GET /api/patient/camps`, `GET/POST /api/patient/donations`, `GET /api/patient/notifications`
- **Doctor Portal:** `GET/PUT /api/doctor/profile`, `GET /api/doctor/appointments`, `PATCH /api/doctor/appointments/<id>/status`, `GET /api/doctor/patients`, `GET/POST /api/doctor/chats/<patient_id>`
- **Blood Bank & Chatbot:** `GET /api/inventory`, `GET/POST /api/requests`, `POST /api/chatbot/message`

---

## 6. Verification Commands

- **Frontend TypeScript + Production Build:**
  ```bash
  npm --prefix client run build
  ```
- **Backend System Check & 13-Endpoint API Test Suite:**
  ```bash
  cd django_app
  python manage.py check
  python test_api_endpoints.py
  ```

---

## Machine Learning Module

Hemocare includes two ML models that run alongside the existing rule-based expert system:

### 1. Blood Donor Eligibility Classifier
- **Model**: RandomForestClassifier (scikit-learn)
- **Dataset**: Kaggle — Blood Donation Portal Dataset (10,000 records)
  https://www.kaggle.com/datasets/kundanbedmutha/blood-donation-portal-dataset
- **Features**: Age, Weight_kg, Hemoglobin_g_dL, Total_Donations
- **Target**: Eligible_for_Donation
- **Test accuracy**: 82.20% (0.8220)
- **Endpoint**: POST /api/donor/eligibility

### 2. Symptom Intent Classifier
- **Model**: TF-IDF + Logistic Regression pipeline (scikit-learn)
- **Dataset**: Kaggle — Symptom2Disease (1,200 rows, 24 classes; 1,153 after deduplication)
  https://www.kaggle.com/datasets/niyarrbarman/symptom2disease
- **Input**: free-text symptom description
- **Target**: label (disease class)
- **Test accuracy**: 95.24% (0.9524). Test accuracy reflects a stratified 80/20 split on deduplicated natural-language narratives; no synthetic or duplicated rows are used.
- **Integration**: primary path in POST /api/chatbot/message
  (confidence threshold 0.15, empirically calibrated: gibberish queries score
  ≤0.10 and real symptom narratives start at 0.21, so 0.15 sits mid-gap;
  the rule-based triage still handles anything below the threshold).

### How to retrain
From `django_app\`:
    python train_models.py
Requires both CSVs in `django_app\datasets\`. Models are saved to
`django_app\ml_models\` as `.pkl` files and loaded lazily at runtime.

### Important safety note
The emergency red-flag branch in `chatbot_message_view` always runs BEFORE the ML
classifier. The ML model can never override a critical-symptom emergency response.

