@echo off
title Push HeatShield to GitHub
echo ========================================================
echo Pushing HeatShield to GitHub (Account: trilekhaa)
echo ========================================================
echo.
echo Please make sure you created an empty repository named "heatshield" 
echo at https://github.com/new first!
echo.
pause

git branch -M main
git remote remove origin 2>nul
git remote add origin https://github.com/trilekhaa/heatshield.git
git push -u origin main

echo.
echo ========================================================
echo If you saw "Branch 'main' set up to track remote...",
echo your repository is now permanently saved on GitHub!
echo https://github.com/trilekhaa/heatshield
echo ========================================================
pause
