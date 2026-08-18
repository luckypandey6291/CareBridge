import os
import datetime
import joblib
import pandas as pd
import numpy as np
from care_intelligence.feature_engineering import prepare_feature_vector, FEATURE_COLUMNS
from care_intelligence.no_show_model import train_and_evaluate_model, MODEL_VERSION

class AttendancePredictionService:
    def __init__(self, model_path: str = None):
        if model_path is None:
            base_dir = os.path.dirname(__file__)
            model_path = os.path.join(base_dir, "..", "models", "attendance_v1.joblib")
            data_csv = os.path.join(base_dir, "..", "data", "attendance_synthetic.csv")
            
        self.model_path = model_path
        self.data_csv = os.path.join(os.path.dirname(model_path), "..", "data", "attendance_synthetic.csv")
        self.artifact = None
        self._load_or_train_model()

    def _load_or_train_model(self):
        if os.path.exists(self.model_path):
            try:
                self.artifact = joblib.load(self.model_path)
                print(f"[Prediction Service] Loaded model version: {self.artifact.get('version')}")
                return
            except Exception as e:
                print(f"[Prediction Service] Error loading model artifact: {e}, re-training...")

        # If model doesn't exist, generate synthetic dataset & train model
        train_and_evaluate_model(csv_path=self.data_csv, model_output_path=self.model_path)
        self.artifact = joblib.load(self.model_path)

    def predict_appointment_attendance(
        self,
        appointment_id: str,
        previous_appointments: int,
        previous_no_shows: int,
        previous_cancellations: int,
        booking_lead_days: int,
        appointment_hour: int,
        appointment_day_of_week: int
    ) -> dict:
        predicted_at = datetime.datetime.now(datetime.timezone.utc).isoformat()
        disclaimer = "Prediction is probabilistic and should not be treated as a certainty."

        # COLD START HANDLER: New patient with 0 previous appointments
        if previous_appointments < 1:
            return {
                "appointment_id": appointment_id,
                "probability": None,
                "risk_level": "INSUFFICIENT_DATA",
                "factors": [
                    "First appointment for this patient",
                    "Insufficient historical attendance data"
                ],
                "model_version": MODEL_VERSION,
                "is_cold_start": True,
                "predicted_at": predicted_at,
                "disclaimer": disclaimer
            }

        # Build feature vector (ensures NO DATA LEAKAGE)
        X_df = prepare_feature_vector(
            previous_appointments=previous_appointments,
            previous_no_shows=previous_no_shows,
            previous_cancellations=previous_cancellations,
            booking_lead_days=booking_lead_days,
            appointment_hour=appointment_hour,
            appointment_day_of_week=appointment_day_of_week
        )

        clf = self.artifact["model"]
        prob = float(clf.predict_proba(X_df)[0, 1])
        prob_rounded = round(prob, 4)

        # Risk level categorization
        if prob < 0.35:
            risk_level = "LOW"
        elif prob <= 0.65:
            risk_level = "MEDIUM"
        else:
            risk_level = "HIGH"

        # Deterministic contributing factors calculation (NO LLM)
        factors = []
        if previous_no_shows > 0:
            factors.append(f"{previous_no_shows} previous no-show(s)")
        
        if previous_cancellations > 0:
            factors.append(f"{previous_cancellations} previous cancellation(s)")

        if booking_lead_days >= 7:
            factors.append(f"{booking_lead_days}-day booking lead time")
        elif booking_lead_days == 0:
            factors.append("Same-day appointment booking")

        if appointment_hour in [8, 17]:
            factors.append("Early morning / late evening appointment time")

        if appointment_day_of_week in [0, 4]:  # Monday or Friday
            day_names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
            factors.append(f"{day_names[appointment_day_of_week]} appointment schedule")

        no_show_rate = previous_no_shows / max(previous_appointments, 1)
        if no_show_rate > 0.20:
            factors.append(f"High historical no-show rate ({int(no_show_rate * 100)}%)")

        if not factors:
            factors.append("Consistent prior attendance record")

        return {
            "appointment_id": appointment_id,
            "probability": prob_rounded,
            "risk_level": risk_level,
            "factors": factors,
            "model_version": MODEL_VERSION,
            "is_cold_start": False,
            "predicted_at": predicted_at,
            "disclaimer": disclaimer
        }
