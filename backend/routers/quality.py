"""
Dataset Quality Checker & Auto Problem Detection Router
Detects: class imbalance, time-series, NLP data, outliers, schema issues
Returns a Dataset Health Score (0–100) + detailed report
"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import pandas as pd
import numpy as np
import os
import warnings
warnings.filterwarnings("ignore")

router = APIRouter(prefix="/quality", tags=["quality"])

UPLOAD_DIR = "uploads"


def _detect_time_series(df: pd.DataFrame) -> dict:
    """Check if any column looks like a time/date column."""
    date_cols = []
    for col in df.columns:
        if df[col].dtype == object:
            sample = df[col].dropna().head(20)
            try:
                parsed = pd.to_datetime(sample, infer_datetime_format=True, errors="coerce")
                if parsed.notna().sum() >= len(sample) * 0.8:
                    date_cols.append(col)
            except Exception:
                pass
        elif "date" in col.lower() or "time" in col.lower() or "year" in col.lower():
            date_cols.append(col)
    return {
        "is_time_series": len(date_cols) > 0,
        "date_columns": date_cols,
        "recommendation": "Use time-series models (ARIMA, Prophet) for forecasting tasks." if date_cols else None
    }


def _detect_nlp(df: pd.DataFrame) -> dict:
    """Check if any column contains long text (NLP candidate)."""
    nlp_cols = []
    for col in df.select_dtypes(include=["object"]).columns:
        avg_len = df[col].dropna().astype(str).str.len().mean()
        if avg_len > 80:
            nlp_cols.append({"column": col, "avg_length": round(avg_len, 1)})
    return {
        "has_nlp_data": len(nlp_cols) > 0,
        "nlp_columns": nlp_cols,
        "recommendation": "Use TF-IDF or transformers for text classification." if nlp_cols else None
    }


def _detect_imbalance(df: pd.DataFrame, target_col: Optional[str] = None) -> dict:
    """Detect class imbalance in the target or all low-cardinality columns."""
    results = {}
    check_cols = [target_col] if target_col and target_col in df.columns else \
        [c for c in df.columns if df[c].nunique() <= 20 and df[c].dtype != float]

    for col in check_cols[:3]:
        vc = df[col].value_counts(normalize=True)
        imbalance_ratio = round(float(vc.max() / vc.min()) if vc.min() > 0 else 99.0, 2)
        is_imbalanced = imbalance_ratio > 3.0
        results[col] = {
            "is_imbalanced": is_imbalanced,
            "imbalance_ratio": imbalance_ratio,
            "class_distribution": {str(k): round(float(v), 4) for k, v in vc.items()},
            "recommendation": "Consider SMOTE oversampling or class_weight='balanced'." if is_imbalanced else None
        }
    return results


def _detect_outliers(df: pd.DataFrame) -> dict:
    """IQR-based outlier detection for all numeric columns."""
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    outlier_summary = {}
    total_outliers = 0

    for col in numeric_cols[:12]:
        q1 = df[col].quantile(0.25)
        q3 = df[col].quantile(0.75)
        iqr = q3 - q1
        lb, ub = q1 - 1.5 * iqr, q3 + 1.5 * iqr
        n_out = int(((df[col] < lb) | (df[col] > ub)).sum())
        pct = round(n_out / len(df) * 100, 2) if len(df) > 0 else 0
        total_outliers += n_out
        outlier_summary[col] = {
            "outlier_count": n_out,
            "outlier_percent": pct,
            "lower_fence": round(float(lb), 4),
            "upper_fence": round(float(ub), 4),
            "severity": "high" if pct > 5 else ("medium" if pct > 1 else "low")
        }

    return {
        "total_outliers": total_outliers,
        "total_outlier_percent": round(total_outliers / (len(df) * max(len(numeric_cols), 1)) * 100, 2),
        "columns": outlier_summary
    }


def _data_quality_checks(df: pd.DataFrame) -> dict:
    """Schema and data integrity checks."""
    total_cells = df.shape[0] * df.shape[1]
    missing_cells = int(df.isnull().sum().sum())
    duplicate_rows = int(df.duplicated().sum())

    col_reports = {}
    for col in df.columns:
        null_c = int(df[col].isnull().sum())
        pct_null = round(null_c / len(df) * 100, 2) if len(df) > 0 else 0
        col_reports[col] = {
            "dtype": str(df[col].dtype),
            "null_count": null_c,
            "null_percent": pct_null,
            "unique_values": int(df[col].nunique()),
            "issue": "HIGH NULLS" if pct_null > 30 else ("LOW NULLS" if pct_null > 5 else "OK")
        }

    return {
        "total_rows": int(df.shape[0]),
        "total_columns": int(df.shape[1]),
        "total_cells": total_cells,
        "missing_cells": missing_cells,
        "missing_percent": round(missing_cells / total_cells * 100, 2) if total_cells > 0 else 0,
        "duplicate_rows": duplicate_rows,
        "duplicate_percent": round(duplicate_rows / len(df) * 100, 2) if len(df) > 0 else 0,
        "columns": col_reports
    }


def _compute_health_score(quality: dict, outliers: dict, imbalance: dict, ts: dict) -> dict:
    """Compute 0–100 health score with per-dimension breakdown."""
    score = 100.0
    deductions = []

    # Completeness (missing data)
    mp = quality["missing_percent"]
    if mp > 30:
        deductions.append(("High missing values", -25))
    elif mp > 10:
        deductions.append(("Moderate missing values", -12))
    elif mp > 2:
        deductions.append(("Minor missing values", -5))

    # Duplicates
    dp = quality["duplicate_percent"]
    if dp > 20:
        deductions.append(("Many duplicate rows", -15))
    elif dp > 5:
        deductions.append(("Some duplicate rows", -7))

    # Outliers
    op = outliers.get("total_outlier_percent", 0)
    if op > 10:
        deductions.append(("High outlier rate", -15))
    elif op > 3:
        deductions.append(("Moderate outliers", -7))

    # Imbalance
    for col, info in imbalance.items():
        if info.get("is_imbalanced"):
            ratio = info.get("imbalance_ratio", 1)
            if ratio > 10:
                deductions.append((f"Severe class imbalance in {col}", -20))
            else:
                deductions.append((f"Class imbalance in {col}", -10))
            break  # deduct once

    # Dataset size
    if quality["total_rows"] < 100:
        deductions.append(("Very small dataset (<100 rows)", -15))
    elif quality["total_rows"] < 500:
        deductions.append(("Small dataset (<500 rows)", -5))

    for _, d in deductions:
        score = max(0, score + d)

    grade = "A" if score >= 85 else "B" if score >= 70 else "C" if score >= 55 else "D" if score >= 40 else "F"
    return {
        "score": round(score, 1),
        "grade": grade,
        "deductions": [{"reason": r, "points": abs(d)} for r, d in deductions],
        "verdict": {
            "A": "Excellent — dataset is clean and ready for ML.",
            "B": "Good — minor issues, proceed with caution.",
            "C": "Fair — fix missing values and outliers before training.",
            "D": "Poor — significant data quality issues found.",
            "F": "Critical — major issues must be resolved first."
        }[grade]
    }


@router.get("/check")
def dataset_quality_check(filename: str = Query(...), target_column: Optional[str] = Query(None)):
    """
    Full dataset quality check.
    Returns: Health Score, completeness, outliers, imbalance, time-series, NLP detection.
    """
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File '{filename}' not found.")

    try:
        df = pd.read_csv(file_path) if filename.endswith(".csv") else pd.read_excel(file_path)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not read file: {e}")

    quality = _data_quality_checks(df)
    outliers = _detect_outliers(df)
    imbalance = _detect_imbalance(df, target_column)
    time_series = _detect_time_series(df)
    nlp = _detect_nlp(df)
    health = _compute_health_score(quality, outliers, imbalance, time_series)

    # Auto problem detection
    detected_problems = []
    if health["score"] < 60:
        detected_problems.append({"type": "data_quality", "severity": "high", "message": "Dataset has significant quality issues."})
    if any(v.get("is_imbalanced") for v in imbalance.values()):
        detected_problems.append({"type": "class_imbalance", "severity": "medium", "message": "Class imbalance detected. Consider SMOTE."})
    if time_series["is_time_series"]:
        detected_problems.append({"type": "time_series", "severity": "info", "message": f"Time-series detected in {time_series['date_columns']}."})
    if nlp["has_nlp_data"]:
        detected_problems.append({"type": "nlp_data", "severity": "info", "message": "Text data detected. Consider TF-IDF or BERT."})
    if outliers["total_outlier_percent"] > 5:
        detected_problems.append({"type": "outliers", "severity": "medium", "message": f"{outliers['total_outlier_percent']}% outlier rate — may hurt model performance."})

    # Smart recommendations
    recommendations = [p for p in [
        quality["missing_percent"] > 5 and "Impute missing values (mean/median for numeric, mode for categorical)",
        quality["duplicate_percent"] > 2 and "Remove duplicate rows before training",
        any(v.get("is_imbalanced") for v in imbalance.values()) and "Apply SMOTE or use class_weight='balanced'",
        time_series["is_time_series"] and "Use time-aware train/test split (no random shuffle)",
        nlp["has_nlp_data"] and "Vectorize text columns with TF-IDF before training",
        quality["total_rows"] < 500 and "Consider data augmentation or gather more samples",
    ] if p]

    return {
        "filename": filename,
        "health_score": health,
        "quality_report": quality,
        "outlier_analysis": outliers,
        "class_imbalance": imbalance,
        "time_series_detection": time_series,
        "nlp_detection": nlp,
        "detected_problems": detected_problems,
        "recommendations": recommendations,
    }
