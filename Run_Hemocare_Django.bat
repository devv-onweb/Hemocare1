@echo off
title Hemocare Management System - SPPU BE Final Year Project (Python / Django)
color 0C

echo =====================================================================
echo         HEMOCARE MANAGEMENT SYSTEM - SPPU BE FINAL YEAR PROJECT
echo           Intelligent Blood Bank, FEFO Dispatch ^& Telemetry
echo =====================================================================
echo.
echo [1/3] Navigating to Django workspace...
cd /d "%~dp0\django_app"

echo [2/3] Verifying database and migrations...
python manage.py migrate --no-input

echo [3/3] Starting Django Development Web Server on http://127.0.0.1:8000 ...
echo.
echo =====================================================================
echo  Open your browser and navigate to:
echo  URL: http://127.0.0.1:8000/
echo.
echo  SPPU VIVA TEST CREDENTIALS:
echo    * Admin:      admin / admin123  (or /admin/)
echo    * Doctor:     dr_sharma / doctor123
echo    * Donor:      rahul_donor / donor123
echo    * Patient:    priya_patient / patient123
echo =====================================================================
echo.
python manage.py runserver 127.0.0.1:8000
pause
