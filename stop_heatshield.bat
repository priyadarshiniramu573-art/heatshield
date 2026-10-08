@echo off
title Stop HeatShield
echo Stopping HeatShield background processes...
powershell -Command "Get-Process -Name python, node -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*Python314*' -or $_.CommandLine -like '*uvicorn*' } | Stop-Process -Force -ErrorAction SilentlyContinue"
echo HeatShield has been stopped.
timeout /t 3
