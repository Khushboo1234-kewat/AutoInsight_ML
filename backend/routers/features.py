"""
Auto Feature Engineering Router
Creates new features automatically:
  - Polynomial features (degree 2)
  - Date/time decomposition → year, month, day, weekday, hour
  - Text → TF-IDF numeric representation
  - Interaction terms (top N feature pairs)
  - Log transform for skewed columns
  - Binning (equal-frequency)
Returns enriched dataset info + downloadable enriched file.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import pandas as pd
import numpy as np
import os
import warnings
warnings.filterwarnings("ignore")

router = APIRouter(prefix="/features", tags=["features"])

UPLOAD_DIR = "uploads"
ENGINEERED_DIR = "uploads/engineered"
os.makedirs(ENGINEERED_DIR, exist_ok=True)


class FeatureEngRequest(BaseModel):
    filename: str
    target_column: Optional[str] = None
    enable_polynomial: bool = True
    polynomial_degree: int = 2
    poly_top_n: int = 5             # use top-N numeric features for polynomial
    enable_date_decompose: bool = True
    enable_log_transform: bool = True
    enable_binning: bool = True
    bins: int = 5
    enable_interactions: bool = True
    interaction_top_n: int = 4      # top-N features for interaction terms
    enable_tfidf: bool = False      # only if text columns exist
    tfidf_max_features: int = 20
    model_config = {"protected_namespaces": ()}


# ─── Feature Engineering Functions ───────────────────────────────────────────

def _date_decompose(df: pd.DataFrame) -> tuple[pd.DataFrame, list]:
    """Detect date columns and decompose into year, month, day, weekday, hour."""
    new_cols = []
    for col in df.select_dtypes(include=["object"]).columns:
        sample = df[col].dropna().head(30)
        try:
            parsed = pd.to_datetime(sample, infer_datetime_format=True, errors="coerce")
            if parsed.notna().sum() >= len(sample) * 0.7:
                dt_series = pd.to_datetime(df[col], infer_datetime_format=True, errors="coerce")
                df[f"{col}_year"]    = dt_series.dt.year
                df[f"{col}_month"]   = dt_series.dt.month
                df[f"{col}_day"]     = dt_series.dt.day
                df[f"{col}_weekday"] = dt_series.dt.weekday
                if dt_series.dt.hour.notna().any():
                    df[f"{col}_hour"] = dt_series.dt.hour
                df = df.drop(columns=[col])
                new_cols += [f"{col}_year", f"{col}_month", f"{col}_day", f"{col}_weekday"]
        except Exception:
            pass
    return df, new_cols


def _log_transform(df: pd.DataFrame, target_col: Optional[str]) -> tuple[pd.DataFrame, list]:
    """Apply log1p to right-skewed numeric columns (skewness > 1)."""
    new_cols = []
    for col in df.select_dtypes(include=[np.number]).columns:
        if col == target_col:
            continue
        if df[col].min() >= 0:
            skew = df[col].skew()
            if abs(skew) > 1.0:
                df[f"{col}_log"] = np.log1p(df[col])
                new_cols.append(f"{col}_log")
    return df, new_cols


def _polynomial_features(df: pd.DataFrame, target_col: Optional[str],
                          top_n: int, degree: int) -> tuple[pd.DataFrame, list]:
    """Add polynomial features for top-N numeric columns."""
    from sklearn.preprocessing import PolynomialFeatures

    num_cols = [c for c in df.select_dtypes(include=[np.number]).columns
                if c != target_col][:top_n]
    if len(num_cols) < 1:
        return df, []

    poly = PolynomialFeatures(degree=degree, include_bias=False, interaction_only=False)
    X_poly = poly.fit_transform(df[num_cols].fillna(0))
    poly_names = poly.get_feature_names_out(num_cols)

    new_cols = []
    for i, name in enumerate(poly_names):
        if name not in num_cols:   # skip original features
            df[name.replace(" ", "_x_")] = X_poly[:, i]
            new_cols.append(name.replace(" ", "_x_"))

    return df, new_cols


def _interaction_terms(df: pd.DataFrame, target_col: Optional[str],
                        top_n: int) -> tuple[pd.DataFrame, list]:
    """Create pairwise interaction features for top-N numeric columns."""
    num_cols = [c for c in df.select_dtypes(include=[np.number]).columns
                if c != target_col][:top_n]
    new_cols = []
    for i in range(len(num_cols)):
        for j in range(i + 1, len(num_cols)):
            c1, c2 = num_cols[i], num_cols[j]
            col_name = f"{c1}_x_{c2}"
            df[col_name] = df[c1] * df[c2]
            new_cols.append(col_name)
    return df, new_cols


def _binning(df: pd.DataFrame, target_col: Optional[str],
             bins: int) -> tuple[pd.DataFrame, list]:
    """Equal-frequency binning for numeric columns."""
    new_cols = []
    for col in df.select_dtypes(include=[np.number]).columns:
        if col == target_col:
            continue
        try:
            df[f"{col}_bin"] = pd.qcut(df[col], q=bins, labels=False, duplicates="drop")
            new_cols.append(f"{col}_bin")
        except Exception:
            pass
    return df, new_cols


def _tfidf_features(df: pd.DataFrame, max_features: int) -> tuple[pd.DataFrame, list]:
    """Convert text columns to TF-IDF numeric features."""
    from sklearn.feature_extraction.text import TfidfVectorizer

    new_cols = []
    for col in df.select_dtypes(include=["object"]).columns:
        avg_len = df[col].dropna().astype(str).str.len().mean()
        if avg_len > 50:
            try:
                vec = TfidfVectorizer(max_features=max_features, stop_words="english")
                tfidf_arr = vec.fit_transform(df[col].fillna("").astype(str)).toarray()
                feat_names = vec.get_feature_names_out()
                for i, fname in enumerate(feat_names):
                    col_name = f"tfidf_{col}_{fname}"
                    df[col_name] = tfidf_arr[:, i]
                    new_cols.append(col_name)
                df = df.drop(columns=[col])
            except Exception:
                pass
    return df, new_cols


# ─── Main Endpoint ────────────────────────────────────────────────────────────

@router.post("/engineer")
def auto_engineer_features(req: FeatureEngRequest):
    """
    Auto-engineer features from the uploaded dataset.
    Returns info about new features and saves enriched CSV.
    """
    file_path = os.path.join(UPLOAD_DIR, req.filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found.")

    df = pd.read_csv(file_path) if req.filename.endswith(".csv") else pd.read_excel(file_path)

    original_cols = df.columns.tolist()
    original_shape = df.shape
    report = {}

    # 1. Date decomposition
    if req.enable_date_decompose:
        df, date_new = _date_decompose(df)
        report["date_features"] = date_new

    # 2. Log transform
    if req.enable_log_transform:
        df, log_new = _log_transform(df, req.target_column)
        report["log_features"] = log_new

    # 3. Binning
    if req.enable_binning:
        df, bin_new = _binning(df, req.target_column, req.bins)
        report["binned_features"] = bin_new

    # 4. Interaction terms
    if req.enable_interactions:
        df, inter_new = _interaction_terms(df, req.target_column, req.interaction_top_n)
        report["interaction_features"] = inter_new

    # 5. Polynomial features
    if req.enable_polynomial and req.polynomial_degree >= 2:
        df, poly_new = _polynomial_features(df, req.target_column,
                                            req.poly_top_n, req.polynomial_degree)
        report["polynomial_features"] = poly_new

    # 6. TF-IDF
    if req.enable_tfidf:
        df, tfidf_new = _tfidf_features(df, req.tfidf_max_features)
        report["tfidf_features"] = tfidf_new

    # Save enriched file
    base = req.filename.rsplit(".", 1)[0]
    out_name = f"{base}_engineered.csv"
    out_path = os.path.join(ENGINEERED_DIR, out_name)
    df.to_csv(out_path, index=False)

    total_new = sum(len(v) for v in report.values())
    new_cols = [c for c in df.columns if c not in original_cols]

    return {
        "status": "success",
        "original_shape": list(original_shape),
        "new_shape": list(df.shape),
        "original_features": len(original_cols),
        "total_new_features": total_new,
        "new_feature_breakdown": {k: len(v) for k, v in report.items()},
        "new_features": new_cols[:50],    # cap for response size
        "enriched_filename": f"engineered/{out_name}",
        "enriched_path": out_path,
        "preview": df.head(5).fillna(0).to_dict(orient="records"),
        "tip": f"Use '{out_name}' as the filename when training models for improved performance."
    }


@router.get("/preview")
def preview_engineered(filename: str):
    """Preview an engineered dataset."""
    path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Engineered file not found.")

    df = pd.read_csv(path)
    return {
        "filename": filename,
        "shape": list(df.shape),
        "columns": df.columns.tolist(),
        "preview": df.head(10).fillna(0).to_dict(orient="records")
    }
