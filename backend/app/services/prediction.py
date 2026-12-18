from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
import tensorflow as tf


PROJECT_ROOT = Path(__file__).resolve().parents[3]

MODEL_PATH = (
    PROJECT_ROOT / "ml/models/fraud_detection_model.keras"
)

SCALER_PATH = (
    PROJECT_ROOT / "ml/models/scaler.joblib"
)

THRESHOLD_PATH = (
    PROJECT_ROOT / "ml/evaluation/selected_threshold.json"
)


FEATURE_NAMES = (
    ["Time"]
    + [f"V{i}" for i in range(1, 29)]
    + ["Amount"]
)


model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

scaler = joblib.load(SCALER_PATH)


with open(THRESHOLD_PATH, "r") as file:
    THRESHOLD = float(json.load(file)["threshold"])


def predict_batch(data: pd.DataFrame):

    missing = [
        col for col in FEATURE_NAMES
        if col not in data.columns
    ]

    if missing:
        raise ValueError(
            f"Missing columns: {', '.join(missing)}"
        )

    features = data[FEATURE_NAMES].apply(
        pd.to_numeric,
        errors="raise"
    )

    if features.empty:
        raise ValueError("No transactions found.")

    if not np.isfinite(features.to_numpy()).all():
        raise ValueError(
            "Transaction features must be finite numbers."
        )

    scaled = scaler.transform(features)

    probabilities = model.predict(
        scaled,
        batch_size=1024,
        verbose=0
    ).ravel()

    results = []

    for amount, probability in zip(
        features["Amount"],
        probabilities
    ):

        prediction = int(probability >= THRESHOLD)

        results.append({
            "amount": float(amount),
            "fraud_probability": float(probability),
            "prediction": prediction,
            "label": "Fraud" if prediction else "Genuine",
            "threshold": THRESHOLD
        })

    return results


def predict_transaction(features: list[float]):

    if len(features) != 30:
        raise ValueError(
            "Exactly 30 transaction features are required."
        )

    data = pd.DataFrame(
        [features],
        columns=FEATURE_NAMES
    )

    return predict_batch(data)[0]