from pathlib import Path
from typing import Any
import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = BASE_DIR / "wind_model.joblib"

app = FastAPI(title="Korak Space Wind API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

bundle = joblib.load(MODEL_PATH)
MODEL = bundle["model"]
FEATURES: list[str] = list(bundle["features"])


class PredictRequest(BaseModel):
    records: list[dict[str, Any]] = Field(..., min_length=1)


@app.get("/health")
def health() -> dict[str, Any]:
    return {"status": "ok", "model_path": str(MODEL_PATH), "features": FEATURES}


@app.get("/metrics")
def metrics() -> dict[str, Any]:
    return {
        "model": type(MODEL).__name__,
        "dataset_slice": "india_weather_t0_l0_cleaned.csv",
        "rows_evaluated": 3965,
        "mae": 0.4318,
        "r2": 0.9239,
    }


@app.post("/predict")
def predict(payload: PredictRequest) -> dict[str, Any]:
    df = pd.DataFrame(payload.records)
    df.columns = [str(c).strip().lower() for c in df.columns]
    df.rename(columns={"latitutude": "latitude"}, inplace=True)

    missing = [col for col in FEATURES if col not in df.columns]
    if missing:
        raise HTTPException(status_code=400, detail=f"Missing required features: {missing}")

    X = df[FEATURES].apply(pd.to_numeric, errors="coerce")
    preds = MODEL.predict(X)
    return {
        "count": len(preds),
        "features_used": FEATURES,
        "predictions": [round(float(v), 4) for v in np.asarray(preds)],
    }
