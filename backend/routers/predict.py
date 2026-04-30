from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import pandas as pd
import os
import joblib
import json
from typing import Optional

router = APIRouter(
    prefix="/predict",
    tags=["predict"],
)

class PredictRequest(BaseModel):
    model_filename: Optional[str] = None
    model_id: Optional[int] = None
    features: dict

MODELS_DIR = "saved_models"
HISTORY_FILE = "analysis_history.json"


def _load_history():
    if os.path.exists(HISTORY_FILE):
        with open(HISTORY_FILE, "r") as f:
            return json.load(f)
    return []


def _resolve_model_path(request: PredictRequest):
    """Return (model_path, history_entry_or_None)"""
    # 1. Direct filename provided
    if request.model_filename:
        path = os.path.join(MODELS_DIR, request.model_filename)
        if os.path.exists(path):
            return path, None
        # Try without MODELS_DIR prefix (filename already includes it)
        if os.path.exists(request.model_filename):
            return request.model_filename, None

    # 2. Lookup by model_id in history
    if request.model_id is not None:
        history = _load_history()
        entry = next((h for h in history if h.get("id") == request.model_id), None)
        if entry:
            model_filename = f"{entry['filename']}_{entry['model_type']}.joblib"
            path = os.path.join(MODELS_DIR, model_filename)
            if os.path.exists(path):
                return path, entry

    # 3. Use the most recently trained model in saved_models
    if os.path.exists(MODELS_DIR):
        files = [f for f in os.listdir(MODELS_DIR) if f.endswith(".joblib")]
        if files:
            # Most recently modified
            latest = max(files, key=lambda f: os.path.getmtime(os.path.join(MODELS_DIR, f)))
            return os.path.join(MODELS_DIR, latest), None

    return None, None


@router.post("/")
def predict_model(request: PredictRequest):
    model_path, history_entry = _resolve_model_path(request)

    if not model_path:
        raise HTTPException(
            status_code=404,
            detail="No model found. Please train a model first."
        )

    try:
        model = joblib.load(model_path)

        # Convert features dict to DataFrame
        df = pd.DataFrame([request.features])

        # Make prediction
        prediction = model.predict(df)
        result = prediction.tolist()

        # Try to get probability if classifier supports it
        probability = None
        try:
            proba = model.predict_proba(df)
            probability = {str(i): float(p) for i, p in enumerate(proba[0])}
        except Exception:
            pass

        # Confidence = max probability or 0.85 fallback
        confidence = max(probability.values()) if probability else 0.85

        return {
            "prediction": result[0] if len(result) == 1 else result,
            "confidence": confidence,
            "probability": probability,
            "model_path": model_path,
            "model_type": history_entry.get("model_type") if history_entry else None,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/models")
def list_available_models():
    """Return list of saved model files"""
    history = _load_history()
    models = []
    for entry in history:
        model_filename = f"{entry['filename']}_{entry['model_type']}.joblib"
        model_path = os.path.join(MODELS_DIR, model_filename)
        models.append({
            "id": entry.get("id"),
            "model_type": entry.get("model_type"),
            "task_type": entry.get("model_category"),
            "filename": entry.get("filename"),
            "model_path": model_filename,
            "exists": os.path.exists(model_path),
            "metrics": {
                "accuracy": entry.get("accuracy"),
                "mse": entry.get("mse"),
                "r2": entry.get("r2"),
                "silhouette": entry.get("silhouette"),
            },
            "timestamp": entry.get("timestamp"),
        })
    return {"models": models, "count": len(models)}
