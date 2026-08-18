import os
import random
import uuid
import datetime
import pandas as pd
import numpy as np

def generate_synthetic_attendance_data(
    num_patients: int = 500,
    num_providers: int = 20,
    num_clinics: int = 4,
    total_appointments: int = 3200,
    output_path: str = None,
    seed: int = 42
) -> pd.DataFrame:
    random.seed(seed)
    np.random.seed(seed)

    patient_ids = [f"P{i+1:04d}" for i in range(num_patients)]
    provider_ids = [f"PRV{i+1:03d}" for i in range(num_providers)]
    clinic_ids = [f"CLN{i+1:02d}" for i in range(num_clinics)]

    # Assign baseline reliability behavior to patients (0.05 to 0.50 no-show probability)
    patient_baseline_risk = {
        p_id: np.clip(np.random.beta(2, 8), 0.05, 0.55)
        for p_id in patient_ids
    }

    # Generate appointment dates spanning 180 days in past to present
    start_date = datetime.date(2026, 2, 1)

    records = []
    
    # Track historical counters per patient sequentially over time
    patient_history = {
        p_id: {"total": 0, "no_shows": 0, "cancellations": 0}
        for p_id in patient_ids
    }

    days_offset_list = sorted([random.randint(0, 180) for _ in range(total_appointments)])

    for i in range(total_appointments):
        apt_id = f"APT-SYNTH-{i+1:05d}"
        p_id = random.choice(patient_ids)
        prv_id = random.choice(provider_ids)
        cln_id = random.choice(clinic_ids)

        days_offset = days_offset_list[i]
        apt_date = start_date + datetime.timedelta(days=days_offset)
        day_of_week_str = apt_date.strftime("%A").upper()
        day_of_week_num = apt_date.weekday()  # 0=Monday, 6=Sunday

        # Appointment hour (8 AM to 5 PM)
        appointment_hour = random.choice([8, 9, 10, 11, 12, 13, 14, 15, 16, 17])

        # Booking lead days (0 to 30 days)
        booking_lead_days = int(np.random.exponential(scale=5.0))
        booking_lead_days = min(booking_lead_days, 30)

        # Snapshot historical features BEFORE this appointment occurs (NO DATA LEAKAGE)
        hist = patient_history[p_id]
        prev_appts = hist["total"]
        prev_no_shows = hist["no_shows"]
        prev_cancellations = hist["cancellations"]

        # Calculate probabilistic no-show probability
        base_p = patient_baseline_risk[p_id]
        
        # Risk modifiers
        # Higher previous no-show count increases risk
        no_show_ratio = (prev_no_shows / max(prev_appts, 1)) if prev_appts > 0 else 0.15
        lead_time_factor = (booking_lead_days / 30.0) * 0.15
        hour_factor = 0.08 if appointment_hour in [8, 17] else 0.0  # Early morning or late evening slightly higher risk
        day_factor = 0.05 if day_of_week_str in ["MONDAY", "FRIDAY"] else 0.0

        p_no_show = base_p + (no_show_ratio * 0.35) + lead_time_factor + hour_factor + day_factor
        
        # Add random noise so predictions are non-deterministic
        p_no_show += np.random.normal(0, 0.05)
        p_no_show = np.clip(p_no_show, 0.02, 0.88)

        # Determine outcome for historical dataset
        no_show_outcome = 1 if random.random() < p_no_show else 0

        # Record pre-appointment feature row
        records.append({
            "appointment_id": apt_id,
            "patient_id": p_id,
            "provider_id": prv_id,
            "clinic_id": cln_id,
            "appointment_date": apt_date.isoformat(),
            "previous_appointments": prev_appts,
            "previous_no_shows": prev_no_shows,
            "previous_cancellations": prev_cancellations,
            "booking_lead_days": booking_lead_days,
            "appointment_hour": appointment_hour,
            "appointment_day_of_week": day_of_week_num,
            "day_name": day_of_week_str,
            "no_show": no_show_outcome
        })

        # Update patient history after appointment outcome
        hist["total"] += 1
        if no_show_outcome == 1:
            hist["no_shows"] += 1
        elif random.random() < 0.1:  # Small chance of cancellation in history
            hist["cancellations"] += 1

    df = pd.DataFrame(records)

    if output_path:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        df.to_csv(output_path, index=False)
        print(f"[Synthetic Data] Successfully generated {len(df)} records at: {output_path}")

    return df

if __name__ == "__main__":
    data_dir = os.path.join(os.path.dirname(__file__), "..", "data")
    csv_path = os.path.join(data_dir, "attendance_synthetic.csv")
    generate_synthetic_attendance_data(output_path=csv_path)
