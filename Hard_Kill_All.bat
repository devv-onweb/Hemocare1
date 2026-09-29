@echo off
title Hard Kill - Hemocare Management System
color 0C

echo ================================================================
echo   [HARD KILL] TERMINATING ALL HEMOCARE DEV PROCESSES...
echo ================================================================
echo.

:: 1. Force kill processes on dev ports (5000, 5173, 3000)
echo [1/3] Terminating all processes on ports 5000, 5173, 3000...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-NetTCPConnection -LocalPort 5000, 5173, 3000 -ErrorAction SilentlyContinue | ForEach-Object { $procId = $_.OwningProcess; Write-Host ('Killing Process PID ' + $procId + ' on Port ' + $_.LocalPort) -ForegroundColor Yellow; Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue }"

:: 2. Force kill Hemocare titled windows
echo [2/3] Closing Hemocare terminal windows...
taskkill /F /FI "WINDOWTITLE eq Hemocare-*" >nul 2>&1

:: 3. Force kill any lingering Node.js and TSX processes
echo [3/3] Terminating any orphan node / tsx processes...
taskkill /F /IM node.exe /T >nul 2>&1

echo.
echo ================================================================
echo   [SUCCESS] ALL HEMOCARE SERVERS AND PROCESSES HARD KILLED!
echo   Ports 5000, 5173 are now completely free.
echo ================================================================
echo.
pause
exit
