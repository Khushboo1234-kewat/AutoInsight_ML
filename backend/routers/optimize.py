"""
Hyperparameter Optimization Router
Supports: Optuna (Bayesian), GridSearchCV, RandomizedSearchCV
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any
import pandas as pd
import numpy as np
import os
import json
import time
import joblib
import warnings
warnings.filterwarnings("ignore")

router = APIRouter(prefix="/optimize", tags=["optimize"])

UPLOAD_DIR = "uploads"
MODELS_DIR = "saved_models"
os.makedirs(MODELS_DIR, exist_ok=True)


class OptimizeRequest(BaseModel):
    filename: str
    target_column: str
    model_type: str
    method: str = "optuna"      # "optuna" | "grid" | "random"
    n_trials: int = 30          # for Optuna
    cv_folds: int = 3
    model_config = {"protected_namespaces": ()}


def _load_and_prepare(filename: str, target_column: str):
    """Load, clean, and encode dataset. Returns X, y, task_type."""
    from sklearn.preprocessing import LabelEncoder

    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found. Please upload first.")

    df = pd.read_csv(file_path) if filename.endswith(".csv") else pd.read_excel(file_path)

    # Clean
    df = df.drop_duplicates()
    num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    cat_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
    df[num_cols] = df[num_cols].fillna(df[num_cols].mean())
    for col in cat_cols:
        if not df[col].mode().empty:
            df[col] = df[col].fillna(df[col].mode()[0])

    if target_column not in df.columns:
        raise HTTPException(status_code=400, detail=f"Target column '{target_column}' not found.")

    # Encode categoricals (except target)
    df_enc = df.copy()
    for col in df_enc.select_dtypes(exclude=[np.number]).columns:
        if col != target_column:
            le = LabelEncoder()
            df_enc[col] = le.fit_transform(df_enc[col].astype(str))

    X = df_enc.drop(columns=[target_column])
    y = df_enc[target_column]

    # Determine task
    n_unique = y.nunique()
    is_classification = (y.dtype == object or n_unique <= 20)
    if is_classification and y.dtype == object:
        le = LabelEncoder()
        y = pd.Series(le.fit_transform(y.astype(str)), name=target_column)

    task_type = "classification" if is_classification else "regression"
    return X, y, task_type


# ─── Optuna Optimization ─────────────────────────────────────────────────────

def _optuna_optimize(X, y, model_type: str, task_type: str, n_trials: int, cv_folds: int):
    try:
        import optuna
        optuna.logging.set_verbosity(optuna.logging.WARNING)
    except ImportError:
        raise HTTPException(status_code=500, detail="Optuna not installed. Run: pip install optuna")

    from sklearn.model_selection import cross_val_score

    def objective(trial):
        if model_type == "random_forest":
            from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
            params = {
                "n_estimators": trial.suggest_int("n_estimators", 50, 300),
                "max_depth": trial.suggest_int("max_depth", 3, 20),
                "min_samples_split": trial.suggest_int("min_samples_split", 2, 10),
                "min_samples_leaf": trial.suggest_int("min_samples_leaf", 1, 5),
            }
            model = RandomForestClassifier(**params, random_state=42) if task_type == "classification" \
                else RandomForestRegressor(**params, random_state=42)

        elif model_type == "xgboost":
            from xgboost import XGBClassifier, XGBRegressor
            params = {
                "n_estimators": trial.suggest_int("n_estimators", 50, 300),
                "max_depth": trial.suggest_int("max_depth", 3, 10),
                "learning_rate": trial.suggest_float("learning_rate", 0.01, 0.3),
                "subsample": trial.suggest_float("subsample", 0.6, 1.0),
                "colsample_bytree": trial.suggest_float("colsample_bytree", 0.6, 1.0),
            }
            model = XGBClassifier(**params, use_label_encoder=False, eval_metric="logloss",
                                  verbosity=0, random_state=42) if task_type == "classification" \
                else XGBRegressor(**params, verbosity=0, random_state=42)

        elif model_type == "logistic_regression":
            from sklearn.linear_model import LogisticRegression
            c_val = trial.suggest_float("C", 0.001, 10.0, log=True)
            model = LogisticRegression(C=c_val, max_iter=1000, random_state=42)

        elif model_type == "svm":
            from sklearn.svm import SVC, SVR
            c_val = trial.suggest_float("C", 0.01, 100.0, log=True)
            kernel = trial.suggest_categorical("kernel", ["rbf", "linear", "poly"])
            model = SVC(C=c_val, kernel=kernel, probability=True, random_state=42) if task_type == "classification" \
                else SVR(C=c_val, kernel=kernel)

        elif model_type in ("linear_regression", "ridge_regression"):
            from sklearn.linear_model import Ridge
            alpha = trial.suggest_float("alpha", 0.001, 100.0, log=True)
            model = Ridge(alpha=alpha)

        elif model_type == "lasso_regression":
            from sklearn.linear_model import Lasso
            alpha = trial.suggest_float("alpha", 0.001, 10.0, log=True)
            model = Lasso(alpha=alpha, max_iter=5000)

        elif model_type == "gradient_boosting":
            from sklearn.ensemble import GradientBoostingClassifier, GradientBoostingRegressor
            params = {
                "n_estimators": trial.suggest_int("n_estimators", 50, 200),
                "learning_rate": trial.suggest_float("learning_rate", 0.01, 0.3),
                "max_depth": trial.suggest_int("max_depth", 2, 8),
                "subsample": trial.suggest_float("subsample", 0.6, 1.0),
            }
            model = GradientBoostingClassifier(**params, random_state=42) if task_type == "classification" \
                else GradientBoostingRegressor(**params, random_state=42)
        else:
            raise ValueError(f"Model type '{model_type}' not supported for optimization.")

        scoring = "f1_weighted" if task_type == "classification" else "r2"
        scores = cross_val_score(model, X, y, cv=cv_folds, scoring=scoring, n_jobs=-1)
        return scores.mean()

    study = optuna.create_study(direction="maximize")
    study.optimize(objective, n_trials=n_trials, show_progress_bar=False)

    return study.best_params, study.best_value, [
        {"trial": t.number, "value": round(t.value, 4), "params": t.params}
        for t in study.trials if t.value is not None
    ]


# ─── Grid/Random Search ───────────────────────────────────────────────────────

def _sklearn_optimize(X, y, model_type: str, task_type: str, method: str, cv_folds: int):
    from sklearn.model_selection import GridSearchCV, RandomizedSearchCV

    param_grids = {
        "random_forest": {
            "n_estimators": [50, 100, 200],
            "max_depth": [5, 10, 15, None],
            "min_samples_split": [2, 5],
        },
        "xgboost": {
            "n_estimators": [50, 100, 200],
            "max_depth": [3, 6, 9],
            "learning_rate": [0.01, 0.1, 0.2],
        },
        "logistic_regression": {"C": [0.01, 0.1, 1, 10, 100]},
        "svm": {"C": [0.1, 1, 10], "kernel": ["rbf", "linear"]},
        "ridge_regression": {"alpha": [0.01, 0.1, 1, 10, 100]},
        "lasso_regression": {"alpha": [0.01, 0.1, 1, 10]},
        "gradient_boosting": {
            "n_estimators": [50, 100, 200],
            "learning_rate": [0.05, 0.1, 0.2],
            "max_depth": [3, 5, 7],
        },
    }

    MODEL_FACTORIES = {
        "random_forest": lambda: __import__("sklearn.ensemble", fromlist=["RandomForestClassifier"]).RandomForestClassifier(random_state=42)
                         if task_type == "classification"
                         else __import__("sklearn.ensemble", fromlist=["RandomForestRegressor"]).RandomForestRegressor(random_state=42),
        "logistic_regression": lambda: __import__("sklearn.linear_model", fromlist=["LogisticRegression"]).LogisticRegression(max_iter=1000, random_state=42),
        "svm": lambda: __import__("sklearn.svm", fromlist=["SVC"]).SVC(probability=True, random_state=42)
               if task_type == "classification"
               else __import__("sklearn.svm", fromlist=["SVR"]).SVR(),
        "ridge_regression": lambda: __import__("sklearn.linear_model", fromlist=["Ridge"]).Ridge(),
        "lasso_regression": lambda: __import__("sklearn.linear_model", fromlist=["Lasso"]).Lasso(max_iter=5000),
    }

    if model_type == "xgboost":
        from xgboost import XGBClassifier, XGBRegressor
        base_model = XGBClassifier(use_label_encoder=False, eval_metric="logloss", verbosity=0) \
            if task_type == "classification" else XGBRegressor(verbosity=0)
    elif model_type == "gradient_boosting":
        from sklearn.ensemble import GradientBoostingClassifier, GradientBoostingRegressor
        base_model = GradientBoostingClassifier(random_state=42) if task_type == "classification" \
            else GradientBoostingRegressor(random_state=42)
    else:
        base_model = MODEL_FACTORIES[model_type]()

    param_grid = param_grids.get(model_type, {})
    scoring = "f1_weighted" if task_type == "classification" else "r2"

    if method == "grid":
        search = GridSearchCV(base_model, param_grid, cv=cv_folds, scoring=scoring, n_jobs=-1, verbose=0)
    else:
        search = RandomizedSearchCV(base_model, param_grid, n_iter=20, cv=cv_folds,
                                    scoring=scoring, n_jobs=-1, verbose=0, random_state=42)

    search.fit(X, y)
    return search.best_params_, search.best_score_, []


# ─── Main Endpoint ────────────────────────────────────────────────────────────

@router.post("/")
def auto_optimize(request: OptimizeRequest):
    """
    Auto-optimize a model's hyperparameters.
    Returns best params, best score, and optionally trial history (Optuna).
    Also saves the best model to disk.
    """
    t0 = time.time()
    X, y, task_type = _load_and_prepare(request.filename, request.target_column)

    from sklearn.model_selection import train_test_split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    try:
        if request.method == "optuna":
            best_params, best_score, trials = _optuna_optimize(
                X_train, y_train, request.model_type, task_type,
                request.n_trials, request.cv_folds
            )
        else:
            best_params, best_score, trials = _sklearn_optimize(
                X_train, y_train, request.model_type, task_type,
                request.method, request.cv_folds
            )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Train final model with best params and evaluate on test set
    from sklearn.metrics import accuracy_score, f1_score, r2_score, mean_squared_error

    if request.model_type == "random_forest":
        from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
        final_model = RandomForestClassifier(**best_params, random_state=42) if task_type == "classification" \
            else RandomForestRegressor(**best_params, random_state=42)
    elif request.model_type == "xgboost":
        from xgboost import XGBClassifier, XGBRegressor
        final_model = XGBClassifier(**best_params, use_label_encoder=False, eval_metric="logloss",
                                    verbosity=0, random_state=42) if task_type == "classification" \
            else XGBRegressor(**best_params, verbosity=0, random_state=42)
    elif request.model_type == "logistic_regression":
        from sklearn.linear_model import LogisticRegression
        final_model = LogisticRegression(**best_params, max_iter=1000, random_state=42)
    elif request.model_type == "ridge_regression":
        from sklearn.linear_model import Ridge
        final_model = Ridge(**best_params)
    elif request.model_type == "lasso_regression":
        from sklearn.linear_model import Lasso
        final_model = Lasso(**best_params, max_iter=5000)
    elif request.model_type == "gradient_boosting":
        from sklearn.ensemble import GradientBoostingClassifier, GradientBoostingRegressor
        final_model = GradientBoostingClassifier(**best_params, random_state=42) if task_type == "classification" \
            else GradientBoostingRegressor(**best_params, random_state=42)
    else:
        raise HTTPException(status_code=400, detail=f"Unsupported model: {request.model_type}")

    final_model.fit(X_train, y_train)
    y_pred = final_model.predict(X_test)

    if task_type == "classification":
        test_metrics = {
            "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
            "f1_score": round(float(f1_score(y_test, y_pred, average="weighted", zero_division=0)), 4),
        }
    else:
        mse = mean_squared_error(y_test, y_pred)
        test_metrics = {
            "r2_score": round(float(r2_score(y_test, y_pred)), 4),
            "rmse": round(float(np.sqrt(mse)), 4),
        }

    # Save optimized model
    model_filename = f"{request.filename}_{request.model_type}_optimized.joblib"
    joblib.dump(final_model, os.path.join(MODELS_DIR, model_filename))

    elapsed = round(time.time() - t0, 2)

    return {
        "status": "success",
        "method": request.method,
        "model_type": request.model_type,
        "task_type": task_type,
        "best_params": best_params,
        "cv_best_score": round(float(best_score), 4),
        "test_metrics": test_metrics,
        "optimization_time_s": elapsed,
        "model_path": model_filename,
        "trials": trials[:20],   # return first 20 trials for chart
        "improvement_note": "Model optimized and saved. Use this model for predictions."
    }


@router.get("/supported-models")
def get_supported_models():
    """Return list of model types that can be optimized."""
    return {
        "classification": ["logistic_regression", "svm", "random_forest", "xgboost", "gradient_boosting"],
        "regression": ["ridge_regression", "lasso_regression", "random_forest", "xgboost", "gradient_boosting"],
        "methods": {
            "optuna": "Bayesian optimization — most powerful, finds best params automatically",
            "grid": "Grid Search — exhaustive search, good for small param spaces",
            "random": "Random Search — faster than grid, good balance of speed vs quality",
        }
    }
