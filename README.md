# CareBridge AI — Master Platform Brief & Phase 1 MVP Setup

CareBridge AI is an **AI-powered Healthcare Navigation, Clinic Intelligence, and Health Insurance Intelligence SaaS platform**.
It connects patients, healthcare providers, and clinic administrators into a unified SaaS experience while operating strictly under a **₹0 cost constraint**.

---

## Architecture Overview

- **Frontend (`/frontend`)**: React 18 + Vite + Tailwind CSS (Port 5173).
- **Backend (`/backend`)**: Java 21 + Spring Boot 3 Modular Monolith (Port 8080).
- **AI Microservice (`/ai_service`)**: Python 3.12 + FastAPI Microservice (Port 8000).
- **Database**: PostgreSQL / H2 Database PostgreSQL compatibility mode (Port 5432).
- **Migrations**: Flyway Community Engine.

---

## How to Run the Services Locally

### 1. AI Service (FastAPI)
```bash
cd ai_service
# Create virtual environment (if not already created)
python -m venv venv
# Activate virtual environment
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run FastAPI server
python -m app.main
# Service running at: http://localhost:8000
# Health Check: http://localhost:8000/health
```

### 2. Backend (Spring Boot 3 / Java 21)
```bash
cd backend

# Compile & Run Spring Boot
mvn spring-boot:run
# Backend running at: http://localhost:8080
# Health Check: http://localhost:8080/api/health
```

### 3. Frontend (React 18 + Vite)
```bash
cd frontend

# Install dependencies
npm install

# Run Vite dev server
npm run dev
# Frontend running at: http://localhost:5173
```

---

## Phase 1 Health Matrix Verification

Once all three services are running, open `http://localhost:5173` in your browser. The Phase 1 responsive dashboard will query `GET /api/health` on Spring Boot, which pings both the database connection and the FastAPI microservice `/health` endpoint, displaying live `ONLINE` badges for all system components.
