from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import pandas as pd
import numpy as np
import os

router = APIRouter(prefix="/algo-recommend", tags=["algo-recommend"])
UPLOAD_DIR = "uploads"

SUPERVISED_CLASSIFICATION = [
    {"id": "logistic_regression", "name": "Logistic Regression", "type": "Supervised", "task": "Classification", "desc": "Fast, interpretable linear classifier. Best for linearly separable data.", "strengths": ["Fast", "Interpretable", "Low memory"]},
    {"id": "random_forest", "name": "Random Forest", "type": "Supervised", "task": "Classification", "desc": "Ensemble of decision trees. Robust to overfitting and noise.", "strengths": ["High accuracy", "Feature importance", "Handles missing values"]},
    {"id": "xgboost", "name": "XGBoost", "type": "Supervised", "task": "Classification", "desc": "Gradient boosted trees. State-of-the-art for tabular data.", "strengths": ["Best accuracy", "Handles imbalance", "Fast"]},
    {"id": "svm", "name": "SVM", "type": "Supervised", "task": "Classification", "desc": "Support Vector Machine. Works well in high-dimensional spaces.", "strengths": ["High-dimensional", "Kernel tricks", "Memory efficient"]},
    {"id": "naive_bayes", "name": "Naive Bayes", "type": "Supervised", "task": "Classification", "desc": "Probabilistic classifier based on Bayes theorem.", "strengths": ["Very fast", "Small datasets", "Text data"]},
    {"id": "knn", "name": "K-Nearest Neighbors", "type": "Supervised", "task": "Classification", "desc": "Classifies by majority vote of nearest neighbors.", "strengths": ["No training", "Simple", "Non-linear"]},
]

SUPERVISED_REGRESSION = [
    {"id": "linear_regression", "name": "Linear Regression", "type": "Supervised", "task": "Regression", "desc": "Models linear relationship between features and target.", "strengths": ["Interpretable", "Fast", "No tuning"]},
    {"id": "ridge_regression", "name": "Ridge Regression", "type": "Supervised", "task": "Regression", "desc": "Linear regression with L2 regularization to prevent overfitting.", "strengths": ["Handles multicollinearity", "Stable", "Fast"]},
    {"id": "lasso_regression", "name": "Lasso Regression", "type": "Supervised", "task": "Regression", "desc": "Linear regression with L1 regularization for feature selection.", "strengths": ["Feature selection", "Sparse models", "Interpretable"]},
    {"id": "xgboost_regression", "name": "XGBoost Regressor", "type": "Supervised", "task": "Regression", "desc": "Gradient boosted trees for regression. Handles non-linear patterns.", "strengths": ["Best accuracy", "Non-linear", "Outlier robust"]},
    {"id": "decision_tree", "name": "Decision Tree", "type": "Supervised", "task": "Regression", "desc": "Tree-based model that splits data by feature thresholds.", "strengths": ["Interpretable", "Visual", "Non-linear"]},
]

UNSUPERVISED = [
    {"id": "kmeans", "name": "K-Means Clustering", "type": "Unsupervised", "task": "Clustering", "desc": "Groups data into K clusters by minimizing intra-cluster variance.", "strengths": ["Fast", "Scalable", "Simple"]},
    {"id": "dbscan", "name": "DBSCAN", "type": "Unsupervised", "task": "Clustering", "desc": "Density-based clustering. Finds clusters of arbitrary shape and detects outliers.", "strengths": ["No K needed", "Detects outliers", "Arbitrary shapes"]},
    {"id": "hierarchical", "name": "Hierarchical Clustering", "type": "Unsupervised", "task": "Clustering", "desc": "Builds a hierarchy of clusters using linkage criteria.", "strengths": ["No K needed", "Dendrogram", "Flexible"]},
]

class RecommendRequest(BaseModel):
    filename: str
    target_column: str = ""

@router.post("/")
def recommend_algorithms(req: RecommendRequest):
    file_path = os.path.join(UPLOAD_DIR, req.filename)
    if not os.path.exists(file_path):
        raise HTTPException(404, f"File '{req.filename}' not found")

    try:
        df = pd.read_csv(file_path) if req.filename.endswith(".csv") else pd.read_excel(file_path)
    except Exception as e:
        raise HTTPException(400, f"Cannot read file: {e}")

    n_rows, n_cols = df.shape
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    categorical_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
    missing_pct = float(df.isnull().mean().mean() * 100)

    # Dataset profile
    profile = {
        "rows": n_rows,
        "cols": n_cols,
        "numeric_features": len(numeric_cols),
        "categorical_features": len(categorical_cols),
        "missing_pct": round(missing_pct, 2),
        "is_large": n_rows > 10000,
        "is_high_dim": n_cols > 50,
    }

    has_target = req.target_column and req.target_column in df.columns

    scored_classification = []
    scored_regression = []
    scored_unsupervised = []

    if has_target:
        target = df[req.target_column]
        n_unique = target.nunique()
        is_classification = (target.dtype == object or n_unique <= 20)
        is_regression = not is_classification

        for algo in SUPERVISED_CLASSIFICATION:
            score = 70
            reasons = []
            if algo["id"] == "logistic_regression":
                if n_cols < 20: score += 10; reasons.append("Low feature count suits linear models")
                if n_rows < 5000: score += 5; reasons.append("Small dataset — fast training")
                if missing_pct > 20: score -= 15
            elif algo["id"] == "random_forest":
                score += 10; reasons.append("Robust ensemble method")
                if missing_pct > 10: score += 5; reasons.append("Handles missing values well")
                if n_rows > 1000: score += 5; reasons.append("Large dataset suits ensembles")
            elif algo["id"] == "xgboost":
                score += 15; reasons.append("Best performer on tabular data")
                if n_rows > 500: score += 5; reasons.append("Enough data for boosting")
                if len(categorical_cols) > 3: score += 5; reasons.append("Handles mixed types")
            elif algo["id"] == "svm":
                if profile["is_high_dim"]: score += 15; reasons.append("Excellent for high-dimensional data")
                if n_rows > 5000: score -= 15; reasons.append("Slow on large datasets")
            elif algo["id"] == "naive_bayes":
                if n_rows < 2000: score += 10; reasons.append("Works well with small data")
                if len(categorical_cols) > len(numeric_cols): score += 10; reasons.append("Suited for categorical-heavy data")
            elif algo["id"] == "knn":
                if n_rows > 10000: score -= 20; reasons.append("Slow prediction on large data")
                if n_cols < 15: score += 5; reasons.append("Low dimensions suit KNN")

            scored_classification.append({**algo, "score": min(score, 100), "reasons": reasons, "recommended": False})

        for algo in SUPERVISED_REGRESSION:
            score = 70
            reasons = []
            if algo["id"] == "linear_regression":
                if len(numeric_cols) > 3: score += 5; reasons.append("Multiple numeric features")
                if missing_pct > 20: score -= 10
            elif algo["id"] == "ridge_regression":
                if n_cols > 20: score += 10; reasons.append("Handles multicollinearity")
                score += 5; reasons.append("Stable regularized model")
            elif algo["id"] == "xgboost_regression":
                score += 15; reasons.append("Best non-linear regression")
                if n_rows > 500: score += 5
            elif algo["id"] == "lasso_regression":
                if n_cols > 15: score += 10; reasons.append("Automatic feature selection")
            elif algo["id"] == "decision_tree":
                if n_rows < 3000: score += 5; reasons.append("Visual, interpretable splits")

            scored_regression.append({**algo, "score": min(score, 100), "reasons": reasons, "recommended": False})

        # Mark best for each
        if scored_classification:
            best_clf = max(scored_classification, key=lambda x: x["score"])
            best_clf["recommended"] = True
        if scored_regression:
            best_reg = max(scored_regression, key=lambda x: x["score"])
            best_reg["recommended"] = True

    # Unsupervised scoring
    for algo in UNSUPERVISED:
        score = 65
        reasons = []
        if algo["id"] == "kmeans":
            score += 15; reasons.append("Fast and scalable")
            if profile["is_large"]: score += 10; reasons.append("Handles large datasets well")
        elif algo["id"] == "dbscan":
            if missing_pct < 5: score += 10; reasons.append("Clean data suits DBSCAN")
            reasons.append("Detects outliers automatically")
        elif algo["id"] == "hierarchical":
            if n_rows < 5000: score += 10; reasons.append("Best for smaller datasets")
            reasons.append("Provides dendrogram visualization")

        scored_unsupervised.append({**algo, "score": min(score, 100), "reasons": reasons, "recommended": False})

    best_unsup = max(scored_unsupervised, key=lambda x: x["score"])
    best_unsup["recommended"] = True

    return {
        "profile": profile,
        "has_target": has_target,
        "supervised_classification": sorted(scored_classification, key=lambda x: -x["score"]),
        "supervised_regression": sorted(scored_regression, key=lambda x: -x["score"]),
        "unsupervised": sorted(scored_unsupervised, key=lambda x: -x["score"]),
    }

@router.get("/all")
def get_all_algorithms():
    return {
        "supervised_classification": SUPERVISED_CLASSIFICATION,
        "supervised_regression": SUPERVISED_REGRESSION,
        "unsupervised": UNSUPERVISED,
    }
