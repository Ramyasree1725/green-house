# GreenLoop – Smart Environmental & Waste Management Ecosystem

Complete full-stack platform with **7 User Roles** and **25 Modules**.

## Instant Preview (No Server Required)
Open `preview.html` directly in Chrome or Edge to explore all 25 modules, 7 roles, interactive parameter passing, AI Waste Classifier, Smart Bin IoT telemetry, Marketplace ordering, and Super Admin controls.

## Full-Stack Setup (React + Express + Socket.IO + Python FastAPI)

### Option 1: One-click Windows Script
Double-click `start.bat` to install dependencies and launch:
- **Frontend (React + TypeScript + Tailwind CSS):** `http://localhost:5173`
- **Backend (Node.js + Express + Socket.IO):** `http://localhost:5000`
- **AI Service (Python FastAPI):** `http://localhost:8000`

### Option 2: Manual Terminals
```bash
# Terminal 1 - Backend
cd backend && npm install && npm run dev

# Terminal 2 - AI Microservice
cd ai-service && pip install -r requirements.txt && uvicorn main:app --reload --port 8000

# Terminal 3 - Frontend
cd frontend && npm install && npm run dev
```

### Option 3: Docker Compose (with MongoDB + Redis)
```bash
docker compose up --build
```
