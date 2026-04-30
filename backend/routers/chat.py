from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import time
import os
import json
import pandas as pd

router = APIRouter(prefix="/chat", tags=["chat"])

class ChatRequest(BaseModel):
    message: str
    context: dict = {}

UPLOAD_DIR   = "uploads"
HISTORY_FILE = "analysis_history.json"
MODELS_DIR   = "saved_models"
os.makedirs(UPLOAD_DIR, exist_ok=True)


# ─── Helpers ──────────────────────────────────────────────────────────────────
def _load_history():
    if os.path.exists(HISTORY_FILE):
        with open(HISTORY_FILE, "r") as f:
            return json.load(f)
    return []

def _list_datasets():
    if not os.path.exists(UPLOAD_DIR):
        return []
    return [f for f in os.listdir(UPLOAD_DIR) if f.endswith(('.csv', '.xlsx', '.xls'))]

def _list_models():
    if not os.path.exists(MODELS_DIR):
        return []
    return [f for f in os.listdir(MODELS_DIR) if f.endswith('.joblib')]

def _analyze_file(filename: str) -> str:
    path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(path):
        return f"File '{filename}' not found in uploads."
    try:
        df = pd.read_csv(path) if filename.endswith('.csv') else pd.read_excel(path)
        numeric = df.select_dtypes(include='number').columns.tolist()
        categorical = df.select_dtypes(exclude='number').columns.tolist()
        nulls = int(df.isnull().sum().sum())
        return (
            f"📊 **{filename}**\n"
            f"• Rows: {len(df):,} | Columns: {len(df.columns)}\n"
            f"• Numeric cols: {', '.join(numeric[:5]) or 'none'}\n"
            f"• Categorical cols: {', '.join(categorical[:5]) or 'none'}\n"
            f"• Missing values: {nulls}"
        )
    except Exception as e:
        return f"Could not read '{filename}': {e}"


# ─── Intelligence Engine ───────────────────────────────────────────────────────
def get_response(query: str) -> str:
    q = query.lower().strip()

    # ── Greetings ────────────────────────────────────────────────────────────
    if any(w in q for w in ["hello", "hi ", "hey", "good morning", "good evening"]):
        return "Hi! 👋 I'm your AutoInsight ML Assistant. Ask me about your datasets, models, or ML concepts!"

    # ── Dataset listing ───────────────────────────────────────────────────────
    if any(w in q for w in ["list dataset", "my dataset", "uploaded", "how many file", "what file"]):
        files = _list_datasets()
        if not files:
            return "You haven't uploaded any datasets yet. Go to **Data Upload** to get started!"
        return f"You have {len(files)} dataset(s):\n" + "\n".join(f"• {f}" for f in files)

    # ── Analyze specific file ─────────────────────────────────────────────────
    files = _list_datasets()
    for f in files:
        if f.lower().replace('.csv', '').replace('.xlsx', '') in q or f.lower() in q:
            return _analyze_file(f)

    # ── Model listing ─────────────────────────────────────────────────────────
    if any(w in q for w in ["list model", "my model", "saved model", "trained model"]):
        history = _load_history()
        models  = _list_models()
        if not history and not models:
            return "No models trained yet. Go to **Model Training** to create your first model!"
        lines = []
        for h in history[-5:]:
            acc = f"{h['accuracy']*100:.1f}%" if h.get('accuracy') else \
                  f"R²={h['r2']:.3f}" if h.get('r2') else \
                  f"Sil={h['silhouette']:.3f}" if h.get('silhouette') else "—"
            lines.append(f"• {h['model_type'].replace('_',' ')} on {h['filename']} → {acc}")
        return f"Your last {len(lines)} model(s):\n" + "\n".join(lines)

    # ── Accuracy / performance ─────────────────────────────────────────────────
    if any(w in q for w in ["accuracy", "performance", "best model", "perfect fit", "which model"]):
        history = _load_history()
        if not history:
            return "No training runs yet. Train a model first to compare performance!"
        accs = [(h, h.get('accuracy', 0) or h.get('r2', 0) or h.get('silhouette', 0))
                for h in history]
        best = max(accs, key=lambda x: x[1])
        h, score = best
        score_str = f"{score*100:.1f}%" if h.get('accuracy') else f"{score:.4f}"
        return (
            f"🏆 **Best Model:** {h['model_type'].replace('_',' ')}\n"
            f"• Dataset: {h['filename']}\n"
            f"• Score: {score_str}\n"
            f"• Category: {h['model_category']}\n"
            f"\nTip: Use **AutoML** on the Training page to compare all algorithms automatically!"
        )

    # ── ML Concepts ───────────────────────────────────────────────────────────
    concepts = {
        "overfitting":      "**Overfitting** happens when a model memorizes training data but fails on new data. Fix it with: cross-validation, more data, regularization (Ridge/Lasso), or reducing model complexity.",
        "underfitting":     "**Underfitting** means the model is too simple. Try: a more complex algorithm, adding features, or reducing regularization.",
        "shap":             "**SHAP** (SHapley Additive exPlanations) assigns each feature a 'credit' for the prediction — great for explaining *why* a model made a decision. Find it under the Explainability tab.",
        "lime":             "**LIME** explains individual predictions by approximating the model locally with a simpler one. Available under Explainability.",
        "cross.validat":    "**Cross-Validation** splits data into K folds, trains K times, and averages scores — giving a more reliable accuracy estimate than a single train/test split.",
        "random forest":    "**Random Forest** builds many decision trees and averages their outputs. Great for tabular data, handles missing values well, and rarely overfits.",
        "xgboost":          "**XGBoost** is a gradient boosting algorithm known for winning ML competitions. Fast, accurate, and handles missing values natively.",
        "logistic regress": "**Logistic Regression** is a simple, interpretable classification model. Best for linearly separable data with clear feature importance.",
        "neural network":   "**Neural Networks (MLP)** learn complex non-linear patterns. Powerful but need more data and tuning than tree-based methods.",
        "kmeans":           "**K-Means** partitions data into K clusters by minimizing intra-cluster distance. Fast and scalable but requires specifying K in advance.",
        "precision":        "**Precision** = TP/(TP+FP) — how many of your *positive predictions* were correct. High precision = few false alarms.",
        "recall":           "**Recall** = TP/(TP+FN) — how many *actual positives* you caught. High recall = few missed cases.",
        "f1":               "**F1 Score** = 2×(Precision×Recall)/(Precision+Recall). Balances both precision and recall — best for imbalanced datasets.",
        "r2":               "**R² (R-squared)** measures how well the model explains variance in the target. R²=1 is perfect; R²=0 means no better than the mean.",
        "rmse":             "**RMSE (Root Mean Squared Error)** measures prediction error in the same units as your target. Lower is better.",
        "classification":   "**Classification** predicts a *category* (e.g. spam/not-spam, churn/no-churn). Use Accuracy, F1, Precision, Recall to evaluate.",
        "regression":       "**Regression** predicts a *continuous value* (e.g. house price, temperature). Use R², RMSE, MAE to evaluate.",
        "clustering":       "**Clustering** groups similar data points with no labels (unsupervised). Use Silhouette Score to evaluate quality.",
        "feature import":   "**Feature Importance** shows which input columns most influence predictions. Visible in Results & Explainability tabs.",
        "confusion matrix": "A **Confusion Matrix** shows TP, FP, FN, TN for classification — lets you see *which classes* the model confuses.",
        "scaling":          "**Feature Scaling** (StandardScaler, MinMax) normalizes numeric columns so large-value features don't dominate the model.",
        "imputation":       "**Imputation** fills in missing values — Mean/Median for numbers, Mode for categories, KNN for smarter estimates.",
        "automl":           "**AutoML** automatically trains multiple algorithms and picks the best one. Enable it on the Model Training page!",
        "hyperparameter":   "**Hyperparameters** are settings like tree depth or learning rate. Use the Hyperparameter Tuning page to optimize them with Grid Search or Random Search.",
    }
    for key, reply in concepts.items():
        if key in q:
            return reply

    # ── Navigation hints ───────────────────────────────────────────────────────
    if any(w in q for w in ["how to", "where", "navigate", "upload", "train", "predict", "analytic", "dashboard"]):
        return (
            "Here's a quick navigation guide 🗺️:\n"
            "• **Upload Data** → Data Upload page\n"
            "• **Train Model** → Model Training (Manual or AutoML)\n"
            "• **See Results** → Prediction Results (graphs!)\n"
            "• **Single Prediction** → Prediction → Single\n"
            "• **Batch Prediction** → Prediction → Batch (upload CSV)\n"
            "• **Analytics** → Deep Analytics dashboard\n"
            "• **Work History** → All your training runs & saved models"
        )

    # ── Fallback ──────────────────────────────────────────────────────────────
    return (
        "I'm not sure about that one! Try asking me:\n"
        "• 'List my datasets'\n"
        "• 'What is my best model?'\n"
        "• 'Explain overfitting'\n"
        "• 'What is SHAP?'\n"
        "• 'How do I train a model?'"
    )


@router.post("/query")
async def chat_query(req: ChatRequest):
    try:
        reply = get_response(req.message)
        return {
            "reply": reply,
            "timestamp": time.time(),
            "status": "success"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
