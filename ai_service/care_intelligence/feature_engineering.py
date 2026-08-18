import pandas as pd
import numpy as np

FEATURE_COLUMNS = [
    "previous_appointments",
    "previous_no_shows",
    "previous_cancellations",
    "booking_lead_days",
    "appointment_hour",
    "appointment_day_of_week",
    "historical_no_show_rate",
    "historical_cancellation_rate"
]

def prepare_feature_vector(
    previous_appointments: int,
    previous_no_shows: int,
    previous_cancellations: int,
    booking_lead_days: int,
    appointment_hour: int,
    appointment_day_of_week: int
) -> pd.DataFrame:
    """
    Constructs a 1-row feature DataFrame matching the exact schema used during model training.
    Strictly uses information available BEFORE the appointment happens (NO DATA LEAKAGE).
    """
    denom = max(previous_appointments, 1)
    hist_no_show_rate = previous_no_shows / denom
    hist_cancel_rate = previous_cancellations / denom

    data = {
        "previous_appointments": [previous_appointments],
        "previous_no_shows": [previous_no_shows],
        "previous_cancellations": [previous_cancellations],
        "booking_lead_days": [booking_lead_days],
        "appointment_hour": [appointment_hour],
        "appointment_day_of_week": [appointment_day_of_week],
        "historical_no_show_rate": [hist_no_show_rate],
        "historical_cancellation_rate": [hist_cancel_rate]
    }

    return pd.DataFrame(data)[FEATURE_COLUMNS]

def prepare_dataset_features(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.Series]:
    """
    Transforms raw synthetic DataFrame into X (features) and y (target).
    """
    df = df.copy()
    
    # Calculate derived rates if not already present
    if "historical_no_show_rate" not in df.columns:
        denom = np.maximum(df["previous_appointments"], 1)
        df["historical_no_show_rate"] = df["previous_no_shows"] / denom
        df["historical_cancellation_rate"] = df["previous_cancellations"] / denom

    X = df[FEATURE_COLUMNS]
    y = df["no_show"]
    return X, y
