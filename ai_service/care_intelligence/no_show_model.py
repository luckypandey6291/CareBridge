import os
import sys

# Ensure ai_service root is in sys.path
sys.path.append(os.path.join(os.path.dirname(__file__), ".."))

import joblib
import pandas as pd
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score, confusion_matrix
from care_intelligence.synthetic_data import generate_synthetic_attendance_data
from care_intelligence.feature_engineering import prepare_dataset_features, FEATURE_COLUMNS

MODEL_VERSION = "attendance-v1"

def train_and_evaluate_model(
    csv_path: str = None,
    model_output_path: str = None
) -> dict:
    """
    Trains a Logistic Regression model on historical appointment attendance data using a chronological split.
    Evaluates model performance and serializes trained artifact to disk.
    """
    if csv_path and os.path.exists(csv_path):
        print(f"[Model Trainer] Loading dataset from: {csv_path}")
        df = pd.read_csv(csv_path)
    else:
        print("[Model Trainer] Generating synthetic historical dataset...")
        df = generate_synthetic_attendance_data(output_path=csv_path)

    # Sort chronologically by appointment_date for time-aware train/test split
    df["appointment_date"] = pd.to_datetime(df["appointment_date"])
    df = df.sort_values("appointment_date").reset_index(drop=True)

    X, y = prepare_dataset_features(df)

    # Time-aware split: 80% older appointments -> Train, 20% recent appointments -> Test
    split_idx = int(len(df) * 0.8)
    X_train, X_test = X.iloc[:split_idx], X.iloc[split_idx:]
    y_train, y_test = y.iloc[:split_idx], y.iloc[split_idx:]

    print(f"[Model Trainer] Dataset split — Train: {len(X_train)} records, Test: {len(X_test)} records")

    # Train Logistic Regression model with standard parameters
    clf = LogisticRegression(class_weight="balanced", max_iter=1000, random_state=42)
    clf.fit(X_train, y_train)

    # Predict probabilities & labels on test set
    y_pred = clf.predict(X_test)
    y_prob = clf.predict_proba(X_test)[:, 1]

    # Evaluate metrics
    acc = float(accuracy_score(y_test, y_pred))
    prec = float(precision_score(y_test, y_pred, zero_division=0))
    rec = float(recall_score(y_test, y_pred, zero_division=0))
    f1 = float(f1_score(y_test, y_pred, zero_division=0))
    auc = float(roc_auc_score(y_test, y_prob))
    cm = confusion_matrix(y_test, y_pred).tolist()

    metrics = {
        "model_version": MODEL_VERSION,
        "algorithm": "Logistic Regression",
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1_score": round(f1, 4),
        "roc_auc": round(auc, 4),
        "confusion_matrix": cm,
        "feature_coefficients": dict(zip(FEATURE_COLUMNS, [round(c, 4) for c in clf.coef_[0]])),
        "intercept": round(float(clf.intercept_[0]), 4),
        "disclaimer": "These metrics are evaluated on synthetic prototype data and do not represent real-world clinical performance."
    }

    print("\n" + "="*55)
    print(f"=== CAREBRIDGE ATTENDANCE INTELLIGENCE MODEL EVALUATION ({MODEL_VERSION}) ===")
    print(f"Algorithm: Logistic Regression (scikit-learn)")
    print(f"Train/Test Split: Chronological (80% / 20%)")
    print(f"Accuracy:  {acc:.4f}")
    print(f"Precision: {prec:.4f} (No-Show Class)")
    print(f"Recall:    {rec:.4f} (No-Show Class)")
    print(f"F1-Score:  {f1:.4f}")
    print(f"ROC-AUC:   {auc:.4f}")
    print(f"Confusion Matrix [ [TN, FP], [FN, TP] ]: {cm}")
    print("Feature Coefficients:")
    for feat, coef in metrics["feature_coefficients"].items():
        print(f"  - {feat:30s}: {coef:+.4f}")
    print("\nIMPORTANT DISCLAIMER:")
    print("  " + metrics["disclaimer"])
    print("="*55 + "\n")

    # Save model artifact
    if model_output_path:
        os.makedirs(os.path.dirname(model_output_path), exist_ok=True)
        artifact = {
            "model": clf,
            "feature_names": FEATURE_COLUMNS,
            "metrics": metrics,
            "version": MODEL_VERSION
        }
        joblib.dump(artifact, model_output_path)
        print(f"[Model Trainer] Model artifact saved to: {model_output_path}")

    return metrics

if __name__ == "__main__":
    base_dir = os.path.dirname(__file__)
    data_csv = os.path.join(base_dir, "..", "data", "attendance_synthetic.csv")
    model_path = os.path.join(base_dir, "..", "models", "attendance_v1.joblib")
    train_and_evaluate_model(csv_path=data_csv, model_output_path=model_path)
