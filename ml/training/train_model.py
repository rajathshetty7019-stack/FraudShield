from pathlib import Path
import json
import numpy as np
import tensorflow as tf
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Input, Dense, Dropout
from tensorflow.keras.callbacks import (
    EarlyStopping,
    ModelCheckpoint,
    ReduceLROnPlateau
)


# Reproducibility
tf.keras.utils.set_random_seed(42)


# Project paths
ML_DIR = Path(__file__).resolve().parents[1]

DATA_DIR = ML_DIR / "data" / "processed"
MODEL_DIR = ML_DIR / "models"
EVALUATION_DIR = ML_DIR / "evaluation"

MODEL_DIR.mkdir(parents=True, exist_ok=True)
EVALUATION_DIR.mkdir(parents=True, exist_ok=True)


# Load preprocessed data
print("Loading preprocessed dataset...")

with np.load(DATA_DIR / "processed_data.npz") as data:
    X_train = data["X_train"]
    X_val = data["X_val"]
    y_train = data["y_train"]
    y_val = data["y_val"]


# Load class weights
with open(DATA_DIR / "class_weights.json", "r") as file:
    class_weights = {
        int(key): float(value)
        for key, value in json.load(file).items()
    }


# Build neural network
model = Sequential([
    Input(shape=(30,)),

    Dense(128, activation="relu"),
    Dropout(0.3),

    Dense(64, activation="relu"),
    Dropout(0.3),

    Dense(32, activation="relu"),
    Dropout(0.2),

    Dense(1, activation="sigmoid")
])


# Compile model
model.compile(
    optimizer=tf.keras.optimizers.Adam(
        learning_rate=0.001
    ),
    loss="binary_crossentropy",
    metrics=[
        "accuracy",
        tf.keras.metrics.Precision(name="precision"),
        tf.keras.metrics.Recall(name="recall"),
        tf.keras.metrics.AUC(name="auc"),
        tf.keras.metrics.AUC(
            name="pr_auc",
            curve="PR"
        )
    ]
)

model.summary()


# Training callbacks
callbacks = [
    EarlyStopping(
        monitor="val_pr_auc",
        mode="max",
        patience=5,
        restore_best_weights=True
    ),

    ModelCheckpoint(
        filepath=str(
            MODEL_DIR / "fraud_detection_model.keras"
        ),
        monitor="val_pr_auc",
        mode="max",
        save_best_only=True
    ),

    ReduceLROnPlateau(
        monitor="val_pr_auc",
        mode="max",
        factor=0.5,
        patience=2,
        min_lr=0.00001
    )
]


# Train model
print("\nStarting FraudShield model training...\n")

history = model.fit(
    X_train,
    y_train,
    validation_data=(X_val, y_val),
    epochs=30,
    batch_size=256,
    class_weight=class_weights,
    callbacks=callbacks,
    verbose=1
)


# Save best model
model.save(
    MODEL_DIR / "fraud_detection_model.keras"
)


# Save training history
training_history = {
    key: [float(value) for value in values]
    for key, values in history.history.items()
}

with open(
    EVALUATION_DIR / "training_history.json",
    "w"
) as file:
    json.dump(training_history, file, indent=4)


# Generate training graphs
graphs = [
    ("loss", "Loss", "training_loss.png"),
    ("accuracy", "Accuracy", "training_accuracy.png"),
    ("pr_auc", "PR-AUC", "training_pr_auc.png")
]

for metric, title, filename in graphs:

    plt.figure(figsize=(9, 5))

    plt.plot(
        history.history[metric],
        label="Training"
    )

    plt.plot(
        history.history[f"val_{metric}"],
        label="Validation"
    )

    plt.title(f"FraudShield - Model {title}")
    plt.xlabel("Epoch")
    plt.ylabel(title)
    plt.legend()
    plt.grid(alpha=0.3)
    plt.tight_layout()

    plt.savefig(
        EVALUATION_DIR / filename,
        dpi=150
    )

    plt.close()


print("\n========================================")
print("FraudShield model training completed!")
print("Trained model saved successfully.")
print("Training history saved successfully.")
print("Training graphs saved successfully.")
print("========================================")