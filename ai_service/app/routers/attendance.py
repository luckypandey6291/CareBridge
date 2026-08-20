import sys
import os

# Ensure care_intelligence is importable
sys.path.append(os.path.join(os.path.dirname(__file__), "..", ".."))

from fastapi import APIRouter, Header, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import List, Optional
from app.config import settings
from care_intelligence.prediction_service import AttendancePredictionService

router = APIRouter(prefix="", tags=["Attendance Intelligence"])

prediction_service = AttendancePredictionService()

VALID_INTERNAL_SECRETS = {
    settings.INTERNAL_SERVICE_SECRET,
    "carebridge-internal-dev-secret",
    "carebridge-internal-prod-secret-2026"
}

def verify_internal_auth(x_internal_secret: str = Header(...)):
    if x_internal_secret not in VALID_INTERNAL_SECRETS:
        raise HTTPException(status_code=403, detail="Invalid internal service secret")

class SinglePredictionRequest(BaseModel):
    appointment_id: str
    previous_appointments: int = Field(ge=0, default=0)
    previous_no_shows: int = Field(ge=0, default=0)
    previous_cancellations: int = Field(ge=0, default=0)
    booking_lead_days: int = Field(ge=0, default=0)
    appointment_hour: int = Field(ge=0, le=23, default=10)
    appointment_day_of_week: int = Field(ge=0, le=6, default=0)

class BatchPredictionRequest(BaseModel):
    appointments: List[SinglePredictionRequest]

@router.post("/predict-attendance", dependencies=[Depends(verify_internal_auth)])
def predict_single_attendance(req: SinglePredictionRequest):
    try:
        return prediction_service.predict_appointment_attendance(
            appointment_id=req.appointment_id,
            previous_appointments=req.previous_appointments,
            previous_no_shows=req.previous_no_shows,
            previous_cancellations=req.previous_cancellations,
            booking_lead_days=req.booking_lead_days,
            appointment_hour=req.appointment_hour,
            appointment_day_of_week=req.appointment_day_of_week
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/predict-attendance/batch", dependencies=[Depends(verify_internal_auth)])
def predict_batch_attendance(req: BatchPredictionRequest):
    try:
        results = []
        for apt in req.appointments:
            res = prediction_service.predict_appointment_attendance(
                appointment_id=apt.appointment_id,
                previous_appointments=apt.previous_appointments,
                previous_no_shows=apt.previous_no_shows,
                previous_cancellations=apt.previous_cancellations,
                booking_lead_days=apt.booking_lead_days,
                appointment_hour=apt.appointment_hour,
                appointment_day_of_week=apt.appointment_day_of_week
            )
            results.append(res)
        return {"predictions": results, "total": len(results)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
