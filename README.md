# FraudShield

## Financial Fraud Detection Using Deep Learning

FraudShield is a financial fraud detection application that uses an Artificial Neural Network (ANN) to identify potentially fraudulent financial transactions.

## Features

- Financial transaction analysis through CSV upload.
- Automatic extraction and preprocessing of 30 input features.
- Deep learning-based fraud classification.
- Interactive transaction monitoring dashboard.
- Transaction history, search, filtering and CSV export.
- Rule-based suspicious URL detection.
- Model performance monitoring.
- Persistent SQLite database.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Visualization | Chart.js |
| Backend | Python, FastAPI |
| Deep Learning | TensorFlow, Keras |
| Data Processing | Pandas, NumPy, Scikit-learn |
| Database | SQLite |
| Development Environment | VS Code |
| Python Version | 3.11 |

## Model Performance

The model was developed using a credit card fraud dataset containing 284,807 transactions.

| Metric | Result |
|---|---:|
| Accuracy | 99.95% |
| Precision | 89.55% |
| Recall | 81.08% |
| F1 Score | 85.11% |
| ROC-AUC | 0.9690 |
| Average Precision | 74.63% |
| Test Transactions | 42,722 |

These results are based on the held-out test dataset.

## Project Structure

- backend/ — FastAPI application and prediction services.
- frontend/ — Website interface.
- ml/ — Dataset, preprocessing, training, trained model and evaluation.
- database/ — SQLite database.
- backups/ — Database backups.
- tests/ — Sample transaction files.
- docs/ — Project documentation.
- requirements.txt — Python dependencies.
- start_backend.bat — Backend startup script.
- start_frontend.bat — Frontend startup script.

## How to Run

1. Double-click start_backend.bat.
2. Wait for the backend application startup to complete.
3. Double-click start_frontend.bat.
4. Open http://127.0.0.1:5500/index.html.
5. Keep both server windows running.

Backend API documentation: http://127.0.0.1:8000/docs

## CSV Input Format

The input CSV must contain Time, V1 through V28, and Amount.

The Class column is optional.

Use tests/sample_transactions.csv for demonstration.

## Limitations

- Predictions represent potential fraud, not confirmed fraudulent activity.
- The model requires compatible numerical transaction features.
- The URL checker uses heuristic rules rather than deep learning.
- The application is an academic prototype and is not integrated with live banking systems.

## Project Version

FraudShield v1.0 — Academic Mini Project, 2026.