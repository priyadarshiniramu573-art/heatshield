@echo off
title HeatShield CSP Demo Launcher
echo ========================================================
echo   Starting HeatShield Climate Income Protection Platform
echo   (Frontend + Backend + SQLite Database + Real Datasets)
echo ========================================================
echo.

cd /d "%~dp0"

start "HeatShield Backend API (Port 8000)" /D "%~dp0backend" cmd /k "python -m uvicorn main:app --host 127.0.0.1 --port 8000"
timeout /t 3 /nobreak >nul

start "HeatShield Frontend UI (Port 5173)" /D "%~dp0frontend" cmd /k "npm run dev -- --host 127.0.0.1 --port 5173"
timeout /t 4 /nobreak >nul

start http://localhost:5173

echo.
echo Both services are running!
echo - Frontend UI (Latest):   http://localhost:5173
echo - Datasets & Live DB:     http://localhost:5173/datasets
echo - Backend API:            http://localhost:8000
echo - API Summary Endpoint:   http://localhost:8000/api/datasets/summary
echo.
echo Keep the two black terminal windows open during your demo.
echo ========================================================
pause
