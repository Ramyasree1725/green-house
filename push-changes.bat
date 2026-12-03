@echo off
cd /d "%~dp0"
echo ============================================
echo   GreenLoop - Commit and Push Updates
echo ============================================
echo.
git checkout main
if errorlevel 1 goto :err
git pull origin main
if errorlevel 1 goto :err
git add frontend/src/extensions backend/src/extensions ai-service/extensions push-changes.bat
git commit -m "feat: add modular domain extensions, telemetry schemas, and compliance catalogs"
git push origin main
if errorlevel 1 goto :err
echo.
echo SUCCESS! All updates pushed to GitHub.
pause
exit /b 0

:err
echo.
echo Something went wrong. Check the error above.
pause
exit /b 1
