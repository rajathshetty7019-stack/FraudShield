from pathlib import Path
from datetime import datetime, timezone
from contextlib import closing
import sqlite3
import json
import io
import csv

import pandas as pd

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from .services.prediction import (
    predict_transaction,
    predict_batch
)


# Project paths
PROJECT_ROOT = Path(__file__).resolve().parents[2]

DATABASE_PATH = (
    PROJECT_ROOT / "database/fraudshield.db"
)

METRICS_PATH = (
    PROJECT_ROOT / "ml/evaluation/metrics.json"
)

DATABASE_PATH.parent.mkdir(
    parents=True,
    exist_ok=True
)


# Create FastAPI application
app = FastAPI(
    title="FraudShield API",
    description="AI-Powered Financial Fraud Detection",
    version="1.0.0"
)


# Enable frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "http://127.0.0.1:8000",
        "http://localhost:8000"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Database connection
def get_db():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


# Initialize database
def initialize_database():

    with closing(get_db()) as connection:

        connection.execute("""
            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                amount REAL NOT NULL,
                fraud_probability REAL NOT NULL,
                prediction INTEGER NOT NULL,
                label TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)

        connection.commit()


initialize_database()


# Save transaction predictions
def save_transactions(results):

    created_at = datetime.now(
        timezone.utc
    ).isoformat()

    records = [
        (
            item["amount"],
            item["fraud_probability"],
            item["prediction"],
            item["label"],
            created_at
        )
        for item in results
    ]

    with closing(get_db()) as connection:

        connection.executemany("""
            INSERT INTO transactions (
                amount,
                fraud_probability,
                prediction,
                label,
                created_at
            )
            VALUES (?, ?, ?, ?, ?)
        """, records)

        connection.commit()


# Request model
class TransactionRequest(BaseModel):
    features: list[float]


# Backend status
@app.get("/")
def home():

    return {
        "application": "FraudShield",
        "status": "Running",
        "model": "Deep Learning ANN",
        "database": "SQLite"
    }


# Single transaction prediction
@app.post("/predict")
def predict(request: TransactionRequest):

    try:

        result = predict_transaction(
            request.features
        )

        save_transactions([result])

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# Bulk CSV fraud detection
@app.post("/predict-csv")
def predict_csv(file: UploadFile = File(...)):

    if not (file.filename or "").lower().endswith(".csv"):

        raise HTTPException(
            status_code=400,
            detail="Please upload a CSV file."
        )

    try:

        # Maximum upload size: 200 MB
        content = file.file.read(
            200 * 1024 * 1024 + 1
        )

        if len(content) > 200 * 1024 * 1024:

            raise ValueError(
                "CSV file exceeds the 200 MB limit."
            )

        data = pd.read_csv(
            io.BytesIO(content)
        )

        results = predict_batch(data)

        save_transactions(results)

        fraud_count = sum(
            item["prediction"]
            for item in results
        )

        total = len(results)

        genuine_count = total - fraud_count

        return {
            "filename": file.filename,
            "total_transactions": total,
            "fraud_transactions": fraud_count,
            "genuine_transactions": genuine_count,
            "fraud_rate": round(
                fraud_count / total * 100, 2
            ),
            "results": results[:100]
        }

    except (ValueError, pd.errors.ParserError) as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# Dashboard statistics
@app.get("/dashboard")
def dashboard():

    with closing(get_db()) as connection:

        row = connection.execute("""
            SELECT
                COUNT(*) AS total_transactions,

                COALESCE(
                    SUM(prediction), 0
                ) AS fraud_transactions,

                COALESCE(
                    SUM(amount), 0
                ) AS total_amount,

                COALESCE(
                    SUM(
                        CASE
                            WHEN prediction = 1
                            THEN amount
                            ELSE 0
                        END
                    ), 0
                ) AS fraud_amount

            FROM transactions
        """).fetchone()

    total = row["total_transactions"]
    fraud = row["fraud_transactions"]

    return {
        "total_transactions": total,
        "fraud_transactions": fraud,
        "genuine_transactions": total - fraud,
        "total_amount": round(
            row["total_amount"], 2
        ),
        "fraud_amount": round(
            row["fraud_amount"], 2
        ),
        "fraud_rate": round(
            fraud / total * 100, 2
        ) if total else 0
    }


# Transaction history
@app.get("/transactions")
def transactions(
    limit: int = 100,
    offset: int = 0,
    label: str = "All"
):

    limit = max(1, min(limit, 1000))
    offset = max(0, offset)

    with closing(get_db()) as connection:

        if label in ["Fraud", "Genuine"]:

            rows = connection.execute("""
                SELECT * FROM transactions
                WHERE label = ?
                ORDER BY id DESC
                LIMIT ? OFFSET ?
            """, (label, limit, offset)).fetchall()

        else:

            rows = connection.execute("""
                SELECT * FROM transactions
                ORDER BY id DESC
                LIMIT ? OFFSET ?
            """, (limit, offset)).fetchall()

    return [dict(row) for row in rows]


# Actual model performance
@app.get("/model-performance")
def model_performance():

    if not METRICS_PATH.exists():

        raise HTTPException(
            status_code=404,
            detail="Model evaluation metrics not found."
        )

    with open(
        METRICS_PATH,
        "r",
        encoding="utf-8"
    ) as file:

        return json.load(file)


# Export transaction history
@app.get("/transactions/export")
def export_transactions():

    def generate_csv():

        output = io.StringIO()
        writer = csv.writer(output)

        writer.writerow([
            "ID",
            "Amount",
            "Fraud Score",
            "Prediction",
            "Label",
            "Created At"
        ])

        yield output.getvalue()

        output.seek(0)
        output.truncate(0)

        with closing(get_db()) as connection:

            rows = connection.execute("""
                SELECT * FROM transactions
                ORDER BY id DESC
            """)

            for row in rows:

                writer.writerow([
                    row["id"],
                    row["amount"],
                    row["fraud_probability"],
                    row["prediction"],
                    row["label"],
                    row["created_at"]
                ])

                yield output.getvalue()

                output.seek(0)
                output.truncate(0)

    return StreamingResponse(
        generate_csv(),
        media_type="text/csv",
        headers={
            "Content-Disposition":
            "attachment; filename=fraudshield_history.csv"
        }
    )
    # ===================================
# URL SECURITY CHECKER API
# ===================================

from pydantic import BaseModel
from fastapi import HTTPException

from backend.app.services.url_checker import analyze_url


class URLCheckRequest(BaseModel):
    url: str


@app.post("/check-url")
def check_url(request: URLCheckRequest):

    try:

        return analyze_url(request.url)

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )