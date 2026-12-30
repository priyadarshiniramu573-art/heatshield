@echo off
title Rebuild HeatShield Production Bundle
echo Building frontend production bundle (frontend/dist)...
cd /d "%~dp0frontend"
call npm run build
echo.
echo Done! Now port 8000 (http://localhost:8000) also serves the latest Datasets & DB page.
pause
