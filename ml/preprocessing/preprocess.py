from pathlib import Path
import json
import pandas as pd
import numpy as np
import joblib

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.utils.class_weight import compute_class_weight


# Project paths
ML_DIR = Path(__file__).resolve().parents[1]

DATA_PATH = ML_DIR / "data" / "creditcard.csv"
MODEL_DIR = ML_DIR / "models"
PROCESSED_DIR = ML_DIR / "data" / "processed"

MODEL_DIR.mkdir(parents=True, exist_ok=True)
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)


# Load dataset
print("Loading dataset...")

df = pd.read_csv(DATA_PATH)

print("Dataset shape:", df.shape)
print("Missing values:", df.isnull().sum().sum())


# Define input features
feature_names = (
    ["Time"]
    + [f"V{i}" for i in range(1, 29)]
    + ["Amount"]
)

X = df[feature_names]
y = df["Class"]


# Split dataset: 70% training, 15% validation,
# and 15% testing
X_train, X_temp, y_train, y_temp = train_test_split(
    X,
    y,
    test_size=0.30,
    random_state=42,
    stratify=y
)

X_val, X_test, y_val, y_test = train_test_split(
    X_temp,
    y_temp,
    test_size=0.50,
    random_state=42,
    stratify=y_temp
)


# Normalize features using training data only
print("Scaling transaction features...")

scaler = StandardScaler()

X_train = scaler.fit_transform(X_train)
X_val = scaler.transform(X_val)
X_test = scaler.transform(X_test)


# Calculate class weights
classes = np.array([0, 1])

weights = compute_class_weight(
    class_weight="balanced",
    classes=classes,
    y=y_train.to_numpy()
)

class_weights = {
    int(label): float(weight)
    for label, weight in zip(classes, weights)
}


# Save processed datasets
np.savez_compressed(
    PROCESSED_DIR / "processed_data.npz",
    X_train=X_train.astype(np.float32),
    X_val=X_val.astype(np.float32),
    X_test=X_test.astype(np.float32),
    y_train=y_train.to_numpy(),
    y_val=y_val.to_numpy(),
    y_test=y_test.to_numpy()
)


# Save scaler
joblib.dump(
    scaler,
    MODEL_DIR / "scaler.joblib"
)


# Save class weights
with open(
    PROCESSED_DIR / "class_weights.json",
    "w"
) as file:
    json.dump(class_weights, file, indent=4)


# Display results
print("\nTraining samples:", len(X_train))
print("Validation samples:", len(X_val))
print("Testing samples:", len(X_test))

print("\nClass weights:", class_weights)

print("\nScaler saved successfully.")
print("Processed dataset saved successfully.")
print("Data preprocessing completed successfully!")