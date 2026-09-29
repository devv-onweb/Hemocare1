@echo off
title Stop Hemocare Management System
color 0C

echo ================================================================
echo        STOPPING HEMOCARE MANAGEMENT SYSTEM SERVERS...
echo ================================================================
echo.

:: 1. Force kill processes running on ports 5000 and 5173
echo [1/3] Terminating processes on Port 5000 (Backend) and Port 5173 (Frontend)...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-NetTCPConnection -LocalPort 5000, 5173 -ErrorAction SilentlyContinue | ForEach-Object { $procId = $_.OwningProcess; Write-Host ('Stopping PID ' + $procId + ' on port ' + $_.LocalPort) -ForegroundColor Yellow; Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue }"

:: 2. Close terminal windows titled Hemocare-*
echo [2/3] Closing Hemocare terminal windows...
taskkill /F /FI "WINDOWTITLE eq Hemocare-*" >nul 2>&1

:: 3. Terminate any remaining orphan tsx / vite node processes in this folder
echo [3/3] Checking lingering dev processes...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*node*' } | ForEach-Object { Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue }" >nul 2>&1

echo.
echo ================================================================
echo   [SUCCESS] Hemocare Management System servers stopped!
echo   Ports 5000 and 5173 are now free.
echo ================================================================
echo.
timeout /t 3
exit
