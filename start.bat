@echo off
echo ============================================
echo   GreenLoop - Starting Local Ecosystem
echo ============================================
echo.
echo 1. Installing backend dependencies...
call npm --prefix backend install
echo 2. Installing frontend dependencies...
call npm --prefix frontend install

echo 3. Starting Backend (port 5000)...
start "GreenLoop Backend" cmd /k "cd backend && npm run dev"

echo 4. Starting AI Service (port 8000) if Python is available...
start "GreenLoop AI Service" cmd /k "cd ai-service && python -m uvicorn main:app --reload --port 8000"

echo 5. Starting Frontend (port 5173)...
start "GreenLoop Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo Open http://localhost:5173 in your browser!
pause
