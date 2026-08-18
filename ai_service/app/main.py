from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from app.routers.insurance import router as insurance_router
from app.routers.attendance import router as attendance_router

app = FastAPI(title="CareBridge AI Microservice — Phase 5 & Phase 6")

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "CareBridge AI Microservice"}

app.include_router(insurance_router)
app.include_router(attendance_router)
