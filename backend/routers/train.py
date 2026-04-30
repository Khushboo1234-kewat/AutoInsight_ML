from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import pandas as pd
import os
import joblib
import json
from datetime import datetime

from app.ml_pipeline.preprocessing.clean_data import clean_data
from app.ml_pipeline.preprocessing.encoding import encode_features
from app.ml_pipeline.training.train_model import get_model_instance
from app.core.constants import CLASSIFICATION_MODELS, REGRESSION_MODELS, CLUSTERING_MODELS

router = APIRouter(
    prefix="/train",
    tags=["train"],
)

class TrainRequest(BaseModel):
    filename: str
    target_column: str = ""
    model_type: str
    task_type: str = "classification"
    test_size: float = 0.2
    n_clusters: int = 3
    hyperparameters: dict = None

    model_config = {"protected_namespaces": ()}

UPLOAD_DIR = "uploads"

@router.post("/")
def train_model(request: TrainRequest):
    file_path = os.path.join(UPLOAD_DIR, request.filename)

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found. Please upload a file first.")

    try:
        if file_path.endswith('.csv'):
            df = pd.read_csv(file_path)
        else:
            df = pd.read_excel(file_path)

        df = clean_data(df)
        df = encode_features(df)

        is_clustering = request.model_type in CLUSTERING_MODELS

        model_wrapper = get_model_instance(
            model_type=request.model_type,
            n_clusters=request.n_clusters,
            params=request.hyperparameters
        )

        if is_clustering:
            if request.target_column:
                X = df.drop(columns=[request.target_column], errors='ignore')
            else:
                X = df.select_dtypes(include=['number'])

            results = model_wrapper.train(X=X)
            model_category = "clustering"
        else:
            if not request.target_column:
                raise HTTPException(status_code=400, detail="Target column is required for supervised models.")

            if request.target_column not in df.columns:
                raise HTTPException(status_code=400, detail=f"Target column '{request.target_column}' not found")

            results = model_wrapper.train(df=df, target_column=request.target_column, test_size=request.test_size)

            if request.model_type in CLASSIFICATION_MODELS:
                model_category = "classification"
            else:
                model_category = "regression"

        model = model_wrapper.model
        models_dir = "saved_models"
        os.makedirs(models_dir, exist_ok=True)
        model_filename = f"{request.filename}_{request.model_type}.joblib"
        joblib.dump(model, os.path.join(models_dir, model_filename))

        # Save to history for dashboard updates
        history_file = "analysis_history.json"
        history = []
        if os.path.exists(history_file):
            try:
                with open(history_file, "r") as f:
                    history = json.load(f)
            except:
                history = []
        
        history_entry = {
            "id": len(history) + 1,
            "timestamp": datetime.now().isoformat(),
            "filename": request.filename,
            "model_type": request.model_type,
            "model_category": model_category,
            "target_column": request.target_column,
            "accuracy": results.get("accuracy"),
            "mse": results.get("mse"),
            "r2": results.get("r2"),
            "silhouette": results.get("silhouette_score")
        }
        history.append(history_entry)
        with open(history_file, "w") as f:
            json.dump(history, f, indent=2)

        return {
            "status": "success",
            "id": history_entry["id"],
            "model_type": request.model_type,
            "task_type": model_category,
            "model_category": model_category,
            "results": results,
            "model_path": model_filename,
            "filename": request.filename,
            "target_column": request.target_column,
            "timestamp": history_entry["timestamp"],
            "metrics": {
                "accuracy": results.get("accuracy"),
                "precision": results.get("precision"),
                "recall": results.get("recall"),
                "f1": results.get("f1"),
                "mse": results.get("mse"),
                "r2": results.get("r2"),
                "silhouette_score": results.get("silhouette_score"),
            },
            "hyperparameters": {
                "test_size": request.test_size,
            },
            "algorithm": request.model_type,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
