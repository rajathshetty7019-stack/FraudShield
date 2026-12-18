from pathlib import Path
import json
import numpy as np
import tensorflow as tf
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
    ConfusionMatrixDisplay,
    classification_report,
    precision_recall_curve,
    roc_curve
)


# Project paths
ML_DIR = Path(__file__).resolve().parents[1]

DATA_DIR = ML_DIR / "data" / "processed"
MODEL_DIR = ML_DIR / "models"
EVALUATION_DIR = ML_DIR / "evaluation"

EVALUATION_DIR.mkdir(parents=True, exist_ok=True)


# Load trained model
print("Loading trained FraudShield model...")

model = tf.keras.models.load_model(
    MODEL_DIR / "fraud_detection_model.keras",
    compile=False
)


# Load validation and test datasets
with np.load(DATA_DIR / "processed_data.npz") as data:
    X_val = data["X_val"]
    y_val = data["y_val"]
    X_test = data["X_test"]
    y_test = data["y_test"]


# Select classification threshold using validation data
print("Selecting optimal classification threshold...")

val_probabilities = model.predict(
    X_val,
    batch_size=1024,
    verbose=0
).ravel()

precision, recall, thresholds = precision_recall_curve(
    y_val,
    val_probabilities
)

f1_scores = (
    2 * precision[:-1] * recall[:-1]
    / (precision[:-1] + recall[:-1] + 1e-10)
)

best_index = int(np.argmax(f1_scores))

threshold = float(thresholds[best_index])

print("Selected threshold:", threshold)


# Save selected threshold
with open(
    EVALUATION_DIR / "selected_threshold.json",
    "w"
) as file:
    json.dump(
        {"threshold": threshold},
        file,
        indent=4
    )


# Predict unseen test transactions
print("Evaluating unseen test transactions...")

probabilities = model.predict(
    X_test,
    batch_size=1024,
    verbose=0
).ravel()

predictions = (
    probabilities >= threshold
).astype(int)


# Confusion matrix
cm = confusion_matrix(
    y_test,
    predictions,
    labels=[0, 1]
)

tn, fp, fn, tp = cm.ravel()


# Calculate performance metrics
metrics = {
    "accuracy": float(
        accuracy_score(y_test, predictions)
    ),
    "precision": float(
        precision_score(
            y_test, predictions, zero_division=0
        )
    ),
    "recall": float(
        recall_score(
            y_test, predictions, zero_division=0
        )
    ),
    "f1_score": float(
        f1_score(
            y_test, predictions, zero_division=0
        )
    ),
    "roc_auc": float(
        roc_auc_score(y_test, probabilities)
    ),
    "average_precision": float(
        average_precision_score(
            y_test, probabilities
        )
    ),
    "threshold": threshold,
    "test_transactions": int(len(y_test)),
    "actual_fraud": int(np.sum(y_test == 1)),
    "actual_genuine": int(np.sum(y_test == 0)),
    "predicted_fraud": int(np.sum(predictions == 1)),
    "predicted_genuine": int(np.sum(predictions == 0)),
    "true_negative": int(tn),
    "false_positive": int(fp),
    "false_negative": int(fn),
    "true_positive": int(tp)
}


# Save evaluation metrics
with open(
    EVALUATION_DIR / "metrics.json",
    "w"
) as file:
    json.dump(metrics, file, indent=4)


# Generate confusion matrix graph
fig, ax = plt.subplots(figsize=(7, 6))

display = ConfusionMatrixDisplay(
    confusion_matrix=cm,
    display_labels=["Genuine", "Fraud"]
)

display.plot(
    ax=ax,
    cmap="Blues",
    values_format="d"
)

plt.title("FraudShield - Confusion Matrix")
plt.tight_layout()

plt.savefig(
    EVALUATION_DIR / "confusion_matrix.png",
    dpi=200
)

plt.close()


# Generate ROC curve
fpr, tpr, _ = roc_curve(
    y_test,
    probabilities
)

plt.figure(figsize=(8, 6))

plt.plot(
    fpr,
    tpr,
    label=f"ROC-AUC = {metrics['roc_auc']:.4f}"
)

plt.plot([0, 1], [0, 1], "--", color="gray")

plt.xlabel("False Positive Rate")
plt.ylabel("True Positive Rate")
plt.title("FraudShield - ROC Curve")
plt.legend()
plt.grid(alpha=0.3)
plt.tight_layout()

plt.savefig(
    EVALUATION_DIR / "roc_curve.png",
    dpi=200
)

plt.close()


# Generate precision-recall curve
test_precision, test_recall, _ = precision_recall_curve(
    y_test,
    probabilities
)

plt.figure(figsize=(8, 6))

plt.plot(
    test_recall,
    test_precision,
    label=f"AP = {metrics['average_precision']:.4f}"
)

plt.xlabel("Recall")
plt.ylabel("Precision")
plt.title("FraudShield - Precision Recall Curve")
plt.legend()
plt.grid(alpha=0.3)
plt.tight_layout()

plt.savefig(
    EVALUATION_DIR / "precision_recall_curve.png",
    dpi=200
)

plt.close()


# Print final results
print("\n========================================")
print("FRAUDSHIELD MODEL EVALUATION")
print("========================================")

print(f"Accuracy:  {metrics['accuracy'] * 100:.2f}%")
print(f"Precision: {metrics['precision'] * 100:.2f}%")
print(f"Recall:    {metrics['recall'] * 100:.2f}%")
print(f"F1 Score:  {metrics['f1_score'] * 100:.2f}%")
print(f"ROC-AUC:   {metrics['roc_auc']:.4f}")
print(f"Threshold: {threshold:.4f}")

print("\nConfusion Matrix:")
print(cm)

print("\nClassification Report:")

print(
    classification_report(
        y_test,
        predictions,
        labels=[0, 1],
        target_names=["Genuine", "Fraud"],
        zero_division=0
    )
)

print("\nEvaluation metrics saved successfully.")
print("Evaluation graphs saved successfully.")
print("Model evaluation completed successfully!")