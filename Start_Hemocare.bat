@echo off
title Start Hemocare Management System
color 0A

echo ================================================================
echo        HEMOCARE MANAGEMENT SYSTEM - APPLICATION LAUNCHER
echo ================================================================
echo.

:: Change directory to current script directory
cd /d "%~dp0"

echo [1/3] Starting Backend Server (Port 5000)...
start "Hemocare-Backend" cmd /k "cd /d "%~dp0server" && title Hemocare-Backend && npm run dev"

echo Waiting for backend initialization...
timeout /t 3 /nobreak >nul

echo [2/3] Starting Frontend Client (Port 5173)...
start "Hemocare-Frontend" cmd /k "cd /d "%~dp0client" && title Hemocare-Frontend && npm run dev"

echo Waiting for frontend client...
timeout /t 3 /nobreak >nul

echo [3/3] Opening Hemocare in default browser...
start http://localhost:5173

echo.
echo ================================================================
echo   [SUCCESS] Hemocare Management System is now running!
echo ================================================================
echo   - Frontend Portal:  http://localhost:5173
echo   - Backend API:      http://localhost:5000/api
echo.
echo   Demo Patient Account:
echo     Email:    user@hemocare.org
echo     Password: UserPassword123!
echo.
echo   To stop all servers at any time, run: Stop_Hemocare.bat
echo ================================================================
echo.
pause
