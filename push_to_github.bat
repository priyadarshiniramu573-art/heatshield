@echo off
title Push HeatShield to GitHub
echo ========================================================
echo   PUSH HEATSHIELD TO GITHUB (priyadarshiniramu573-art)
echo ========================================================
echo.
echo Committing any latest updates...
git add -A
git commit -m "HeatShield climate income protection platform" 2>nul

echo.
echo Setting branch to main...
git branch -M main

echo Setting remote repository...
git remote remove origin 2>nul
git remote add origin https://github.com/priyadarshiniramu573-art/heatshield.git

echo.
echo Pushing code to GitHub...
git push -u origin main

echo.
echo ========================================================
echo All done! Check your repository at:
echo https://github.com/priyadarshiniramu573-art/heatshield
echo ========================================================
echo.
pause
