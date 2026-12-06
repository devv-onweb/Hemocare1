@echo off
title Hemocare Management System - SPPU BE Final Year Project
color 0B

echo =====================================================================
echo        HEMOCARE MANAGEMENT SYSTEM - SPPU BE FINAL YEAR PROJECT
echo            Frontend: React + Vite   ^|   Backend: Django REST
echo =====================================================================
echo.

echo [1/4] Checking Django migrations and seeding demo data...
cd /d "%~dp0django_app"
python manage.py migrate --no-input
if errorlevel 1 (
    echo [ERROR] Django migration failed. Check Python environment.
    pause
    exit /b 1
)

python -c "import os, django; os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hemocare_project.settings'); django.setup(); from django.contrib.auth import get_user_model; U = get_user_model(); exec('import seed_data; seed_data.seed()') if not U.objects.filter(username='admin').exists() else print('[OK] Core SPPU seed data present.'); exec('from api import seed_api_data; seed_api_data.seed_api()') if not U.objects.filter(email='user@hemocare.org').exists() else print('[OK] REST API seed data present.')"

echo.
echo [2/4] Starting Django REST Backend on http://127.0.0.1:8000 ...
start "Hemocare Backend (Django :8000)" cmd /k "cd /d "%~dp0django_app" && python manage.py runserver 127.0.0.1:8000"

echo [3/4] Checking React Frontend dependencies...
cd /d "%~dp0client"
if not exist "node_modules" (
    echo Installing frontend packages...
    call npm install
)

echo.
echo [4/4] Starting React + Vite Frontend on http://localhost:5173 ...
echo =====================================================================
echo  LIVE LOCAL URLS:
echo    * React Frontend UI : http://localhost:5173/
echo    * Django REST API   : http://127.0.0.1:8000/api/health
echo    * Django Admin      : http://127.0.0.1:8000/admin/
echo.
echo  SPPU VIVA DEMO CREDENTIALS (React Frontend):
echo    * Patient  : user@hemocare.org       / UserPassword123!
echo    * Doctor   : dr.sharma@hemocare.org  / doctor123
echo    * Hospital : hospital@aiims.edu      / HospitalPassword123!
echo    * Admin    : admin@bloodbank.org     / AdminPassword123!
echo =====================================================================
echo.
call npm run dev
pause
