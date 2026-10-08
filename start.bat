@echo off
echo ========================================================
echo Starting HeatShield Climate Income Protection Platform
echo ========================================================
echo.

start "HeatShield Backend API (Port 8000)" cmd /k "cd backend && python -m uvicorn main:app --host 0.0.0.0 --port 8000"
timeout /t 3 /nobreak >nul

start "HeatShield Frontend UI (Port 5173)" cmd /k "cd frontend && npm run dev -- --host 0.0.0.0 --port 5173"

echo.
echo Both services launched!
echo - Frontend UI: http://localhost:5173
echo - Backend API: http://localhost:8000
echo ========================================================
