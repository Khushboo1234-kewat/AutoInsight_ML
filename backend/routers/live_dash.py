from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import List, Optional
import pandas as pd
import numpy as np
import os
import time
import psutil

router = APIRouter(
    prefix="/live-dash",
    tags=["live-dashboard"],
)

UPLOAD_DIR = "uploads"


# ─── System Stats ─────────────────────────────────────────────────────────────

@router.get("/stats")
def get_live_stats():
    """Returns real-time system health and project activity metrics."""
    try:
        cpu = psutil.cpu_percent(interval=0.5)
        mem = psutil.virtual_memory()
        disk = psutil.disk_usage(os.path.abspath("."))
    except Exception:
        cpu, mem, disk = 0, None, None

    # Count uploaded files
    try:
        uploaded_files = [
            f for f in os.listdir(UPLOAD_DIR)
            if f.endswith((".csv", ".xlsx", ".xls"))
        ]
        file_count = len(uploaded_files)
    except Exception:
        uploaded_files, file_count = [], 0

    return {
        "system": {
            "cpu_percent": round(cpu, 1),
            "memory_percent": round(mem.percent, 1) if mem else 0,
            "memory_used_gb": round(mem.used / 1e9, 2) if mem else 0,
            "memory_total_gb": round(mem.total / 1e9, 2) if mem else 0,
            "disk_percent": round(disk.percent, 1) if disk else 0,
        },
        "project": {
            "datasets_available": file_count,
            "datasets": uploaded_files[:10],
        },
        "timestamp": time.time(),
    }


# ─── Clean Data Visualization ─────────────────────────────────────────────────

@router.get("/clean-data-viz")
def clean_data_viz(filename: str = Query(...)):
    """
    Cleans the specified dataset and returns rich visualization data:
    - Per-column histograms (distribution buckets)
    - Box-plot stats (min, q1, median, q3, max, outliers)
    - Scatter pairs (first two numeric columns)
    - Cleaning report (what was fixed)
    """
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File '{filename}' not found in uploads directory.")

    try:
        df_raw = pd.read_csv(file_path) if filename.endswith(".csv") else pd.read_excel(file_path)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not read file: {e}")

    # ── Cleaning Report ──────────────────────────────────────────────────────
    raw_rows = int(len(df_raw))
    raw_nulls = int(df_raw.isnull().sum().sum())
    raw_dupes = int(df_raw.duplicated().sum())

    df = df_raw.copy()
    df = df.drop_duplicates()

    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    categorical_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()

    # Count per-column nulls before filling
    null_by_col = {col: int(df[col].isnull().sum()) for col in df.columns}

    # Fill numeric cols with mean
    df[numeric_cols] = df[numeric_cols].fillna(df[numeric_cols].mean())
    # Fill categorical cols with mode
    for col in categorical_cols:
        if not df[col].mode().empty:
            df[col] = df[col].fillna(df[col].mode()[0])

    clean_rows = int(len(df))
    clean_nulls = int(df.isnull().sum().sum())

    cleaning_report = {
        "rows_before": raw_rows,
        "rows_after": clean_rows,
        "duplicates_removed": raw_dupes,
        "nulls_before": raw_nulls,
        "nulls_after": clean_nulls,
        "nulls_filled": raw_nulls - clean_nulls,
        "null_by_col": null_by_col,
        "numeric_columns": numeric_cols,
        "categorical_columns": categorical_cols,
    }

    # ── Histograms ───────────────────────────────────────────────────────────
    histograms = {}
    for col in numeric_cols[:8]:   # cap at 8 columns
        series = df[col].dropna()
        counts, bin_edges = np.histogram(series, bins=20)
        histograms[col] = {
            "bins": [round(float(e), 4) for e in bin_edges[:-1]],
            "counts": [int(c) for c in counts],
            "mean": round(float(series.mean()), 4),
            "std": round(float(series.std()), 4),
        }

    # ── Box-plot stats ────────────────────────────────────────────────────────
    boxplots = {}
    for col in numeric_cols[:8]:
        series = df[col].dropna()
        q1 = float(np.percentile(series, 25))
        q3 = float(np.percentile(series, 75))
        iqr = q3 - q1
        lower_fence = q1 - 1.5 * iqr
        upper_fence = q3 + 1.5 * iqr
        outliers = series[(series < lower_fence) | (series > upper_fence)].tolist()
        boxplots[col] = {
            "min": round(float(series.min()), 4),
            "q1": round(q1, 4),
            "median": round(float(series.median()), 4),
            "q3": round(q3, 4),
            "max": round(float(series.max()), 4),
            "outlier_count": len(outliers),
            "outliers_sample": [round(o, 4) for o in outliers[:20]],
        }

    # ── Scatter pairs ─────────────────────────────────────────────────────────
    scatter_pairs = []
    if len(numeric_cols) >= 2:
        sample = df[numeric_cols[:2]].dropna().sample(min(300, len(df)), random_state=42)
        col_x, col_y = numeric_cols[0], numeric_cols[1]
        scatter_pairs = [
            {"x": round(float(r[col_x]), 4), "y": round(float(r[col_y]), 4)}
            for _, r in sample.iterrows()
        ]

    # ── Correlation matrix ────────────────────────────────────────────────────
    corr_data = {}
    if len(numeric_cols) >= 2:
        corr_matrix = df[numeric_cols[:10]].corr().round(3)
        corr_data = corr_matrix.to_dict()

    return {
        "filename": filename,
        "cleaning_report": cleaning_report,
        "histograms": histograms,
        "boxplots": boxplots,
        "scatter": {
            "x_col": numeric_cols[0] if len(numeric_cols) >= 2 else None,
            "y_col": numeric_cols[1] if len(numeric_cols) >= 2 else None,
            "points": scatter_pairs,
        },
        "correlations": corr_data,
    }


# ─── Model Comparison / Perfect Fit ──────────────────────────────────────────

class ModelCompareRequest(BaseModel):
    filename: str
    target_column: str


@router.post("/model-comparison")
def model_comparison(request: ModelCompareRequest):
    """
    Runs multiple ML models on the cleaned dataset and returns comparison metrics.
    Automatically selects the 'Perfect Fit' model.
    """
    file_path = os.path.join(UPLOAD_DIR, request.filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")

    try:
        df = pd.read_csv(file_path) if request.filename.endswith(".csv") else pd.read_excel(file_path)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not read file: {e}")

    # Clean
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    categorical_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
    df[numeric_cols] = df[numeric_cols].fillna(df[numeric_cols].mean())
    for col in categorical_cols:
        if not df[col].mode().empty:
            df[col] = df[col].fillna(df[col].mode()[0])
    df = df.drop_duplicates()

    if request.target_column not in df.columns:
        raise HTTPException(status_code=400, detail=f"Target column '{request.target_column}' not found.")

    try:
        from sklearn.model_selection import train_test_split, cross_val_score
        from sklearn.preprocessing import LabelEncoder
        from sklearn.linear_model import LogisticRegression, LinearRegression, Ridge
        from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor, GradientBoostingClassifier, GradientBoostingRegressor
        from sklearn.tree import DecisionTreeClassifier
        from sklearn.svm import SVC
        from sklearn.metrics import (
            accuracy_score, f1_score, precision_score, recall_score,
            r2_score, mean_squared_error
        )
        import warnings
        warnings.filterwarnings("ignore")
    except ImportError as e:
        raise HTTPException(status_code=500, detail=f"scikit-learn not available: {e}")

    # Encode categorical features
    df_encoded = df.copy()
    for col in df_encoded.select_dtypes(exclude=[np.number]).columns:
        if col != request.target_column:
            le = LabelEncoder()
            df_encoded[col] = le.fit_transform(df_encoded[col].astype(str))

    X = df_encoded.drop(columns=[request.target_column])
    y = df_encoded[request.target_column]

    # Determine task type
    n_unique = y.nunique()
    is_classification = (y.dtype == object or n_unique <= 20)

    if is_classification:
        if y.dtype == object:
            le = LabelEncoder()
            y = le.fit_transform(y.astype(str))

        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        models = {
            "Logistic Regression": LogisticRegression(max_iter=1000, random_state=42),
            "Random Forest": RandomForestClassifier(n_estimators=50, random_state=42),
            "Decision Tree": DecisionTreeClassifier(max_depth=8, random_state=42),
            "Gradient Boosting": GradientBoostingClassifier(n_estimators=50, random_state=42),
            "SVM": SVC(probability=True, random_state=42),
        }

        results = []
        for name, model in models.items():
            try:
                t0 = time.time()
                model.fit(X_train, y_train)
                train_time = round(time.time() - t0, 3)
                y_pred = model.predict(X_test)
                acc = round(float(accuracy_score(y_test, y_pred)), 4)
                f1 = round(float(f1_score(y_test, y_pred, average="weighted", zero_division=0)), 4)
                prec = round(float(precision_score(y_test, y_pred, average="weighted", zero_division=0)), 4)
                rec = round(float(recall_score(y_test, y_pred, average="weighted", zero_division=0)), 4)
                results.append({
                    "model": name,
                    "accuracy": acc,
                    "f1_score": f1,
                    "precision": prec,
                    "recall": rec,
                    "train_time_s": train_time,
                    "task": "classification",
                    "status": "success",
                })
            except Exception as err:
                results.append({"model": name, "status": "failed", "error": str(err)})

        successful = [r for r in results if r.get("status") == "success"]
        if successful:
            best = max(successful, key=lambda r: r["f1_score"])
            best["is_perfect_fit"] = True

    else:
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        models = {
            "Linear Regression": LinearRegression(),
            "Ridge Regression": Ridge(alpha=1.0),
            "Random Forest": RandomForestRegressor(n_estimators=50, random_state=42),
            "Gradient Boosting": GradientBoostingRegressor(n_estimators=50, random_state=42),
        }

        results = []
        for name, model in models.items():
            try:
                t0 = time.time()
                model.fit(X_train, y_train)
                train_time = round(time.time() - t0, 3)
                y_pred = model.predict(X_test)
                r2 = round(float(r2_score(y_test, y_pred)), 4)
                mse = round(float(mean_squared_error(y_test, y_pred)), 4)
                rmse = round(float(np.sqrt(mse)), 4)
                results.append({
                    "model": name,
                    "r2_score": r2,
                    "mse": mse,
                    "rmse": rmse,
                    "train_time_s": train_time,
                    "task": "regression",
                    "status": "success",
                })
            except Exception as err:
                results.append({"model": name, "status": "failed", "error": str(err)})

        successful = [r for r in results if r.get("status") == "success"]
        if successful:
            best = max(successful, key=lambda r: r["r2_score"])
            best["is_perfect_fit"] = True

    return {
        "task_type": "classification" if is_classification else "regression",
        "target_column": request.target_column,
        "dataset_rows": int(len(df)),
        "results": results,
    }
