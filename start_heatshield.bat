@echo off
title HeatShield Permanent Launcher
echo ========================================================
echo Starting HeatShield (Independent of Antigravity)
echo ========================================================
echo.

:: Launch the background process
wscript.exe "%~dp0run_background.vbs"

echo HeatShield is now running in the background!
echo - Web Application URL: http://localhost:8000
echo - This process will KEEP RUNNING even after you close Antigravity.
echo.
echo To stop it anytime, run: stop_heatshield.bat
echo ========================================================
timeout /t 5
