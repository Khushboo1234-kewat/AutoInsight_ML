"""
NLP (Natural Language Processing) Router
Features:
  - Sentiment Analysis (TextBlob)
  - Text Classification via TF-IDF + Logistic Regression
  - Keyword / Top-Term Extraction
  - Text Column Auto-Detection
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import pandas as pd
import numpy as np
import os
import joblib
import warnings
warnings.filterwarnings("ignore")

router = APIRouter(prefix="/nlp", tags=["nlp"])

UPLOAD_DIR = "uploads"
MODELS_DIR = "saved_models"
os.makedirs(MODELS_DIR, exist_ok=True)


# ─── Request schemas ──────────────────────────────────────────────────────────

class SentimentRequest(BaseModel):
    texts: List[str]


class NLPTrainRequest(BaseModel):
    filename: str
    text_column: str
    target_column: str
    model_type: str = "logistic_regression"   # logistic_regression | naive_bayes | svm
    max_features: int = 5000
    ngram_max: int = 2
    model_config = {"protected_namespaces": ()}


class NLPPredictRequest(BaseModel):
    model_name: str
    texts: List[str]
    model_config = {"protected_namespaces": ()}


class KeywordsRequest(BaseModel):
    texts: List[str]
    top_n: int = 15


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/detect-text-columns")
def detect_text_columns(filename: str):
    """Auto-detect which columns are candidates for NLP processing."""
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File '{filename}' not found.")

    df = pd.read_csv(file_path) if filename.endswith(".csv") else pd.read_excel(file_path)

    text_cols = []
    for col in df.select_dtypes(include=["object"]).columns:
        avg_len = df[col].dropna().astype(str).str.len().mean()
        unique_ratio = df[col].nunique() / max(len(df), 1)
        if avg_len > 30:
            text_cols.append({
                "column": col,
                "avg_length": round(avg_len, 1),
                "unique_ratio": round(unique_ratio, 3),
                "sample_values": df[col].dropna().astype(str).head(3).tolist(),
                "nlp_confidence": "high" if avg_len > 100 else "medium"
            })

    return {
        "filename": filename,
        "text_columns": text_cols,
        "recommendation": (
            f"Found {len(text_cols)} text column(s) suitable for NLP. "
            "Use TF-IDF + classification for labeled data, or keyword extraction for exploration."
        ) if text_cols else "No clear text columns detected."
    }


@router.post("/sentiment")
def batch_sentiment(req: SentimentRequest):
    """
    Perform sentiment analysis on a list of texts.
    Returns polarity (-1 to 1), subjectivity (0 to 1), and label.
    """
    try:
        from textblob import TextBlob
    except ImportError:
        raise HTTPException(
            status_code=500,
            detail="TextBlob not installed. Run: pip install textblob"
        )

    results = []
    for text in req.texts[:500]:   # cap at 500
        try:
            blob = TextBlob(str(text))
            pol = round(blob.sentiment.polarity, 4)
            subj = round(blob.sentiment.subjectivity, 4)
            label = "positive" if pol > 0.05 else ("negative" if pol < -0.05 else "neutral")
            results.append({
                "text": str(text)[:200],
                "polarity": pol,
                "subjectivity": subj,
                "label": label
            })
        except Exception as e:
            results.append({"text": str(text)[:100], "error": str(e)})

    # Aggregate stats
    labels = [r["label"] for r in results if "label" in r]
    agg = {lbl: labels.count(lbl) for lbl in ["positive", "negative", "neutral"]}
    avg_pol = round(np.mean([r["polarity"] for r in results if "polarity" in r]), 4) if results else 0

    return {
        "results": results,
        "summary": {
            "total_analyzed": len(results),
            "distribution": agg,
            "average_polarity": avg_pol,
            "overall_sentiment": "positive" if avg_pol > 0.05 else ("negative" if avg_pol < -0.05 else "neutral")
        }
    }


@router.post("/train-classifier")
def train_nlp_classifier(req: NLPTrainRequest):
    """
    Train a text classification model using TF-IDF vectorization.
    Supports: Logistic Regression, Naive Bayes, SVM
    """
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.naive_bayes import MultinomialNB
    from sklearn.svm import LinearSVC
    from sklearn.model_selection import train_test_split
    from sklearn.metrics import (accuracy_score, f1_score,
                                  precision_score, recall_score, classification_report)
    from sklearn.pipeline import Pipeline

    file_path = os.path.join(UPLOAD_DIR, req.filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found.")

    df = pd.read_csv(file_path) if req.filename.endswith(".csv") else pd.read_excel(file_path)

    if req.text_column not in df.columns:
        raise HTTPException(status_code=400, detail=f"Text column '{req.text_column}' not found.")
    if req.target_column not in df.columns:
        raise HTTPException(status_code=400, detail=f"Target column '{req.target_column}' not found.")

    df_clean = df[[req.text_column, req.target_column]].dropna()
    X = df_clean[req.text_column].astype(str).tolist()
    y = df_clean[req.target_column].astype(str).tolist()

    if len(set(y)) < 2:
        raise HTTPException(status_code=400, detail="Target column must have at least 2 classes.")

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    vectorizer = TfidfVectorizer(
        max_features=req.max_features,
        ngram_range=(1, req.ngram_max),
        stop_words="english",
        sublinear_tf=True
    )

    if req.model_type == "naive_bayes":
        clf = MultinomialNB()
    elif req.model_type == "svm":
        clf = LinearSVC(max_iter=2000, random_state=42)
    else:
        clf = LogisticRegression(max_iter=1000, random_state=42)

    pipeline = Pipeline([("tfidf", vectorizer), ("clf", clf)])
    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_test)

    acc = round(float(accuracy_score(y_test, y_pred)), 4)
    f1 = round(float(f1_score(y_test, y_pred, average="weighted", zero_division=0)), 4)
    prec = round(float(precision_score(y_test, y_pred, average="weighted", zero_division=0)), 4)
    rec = round(float(recall_score(y_test, y_pred, average="weighted", zero_division=0)), 4)

    # Save pipeline
    model_name = f"nlp_{req.filename}_{req.text_column}_{req.model_type}"
    model_path = os.path.join(MODELS_DIR, f"{model_name}.joblib")
    joblib.dump(pipeline, model_path)

    # Top TF-IDF features
    tfidf = pipeline.named_steps["tfidf"]
    top_terms = sorted(tfidf.vocabulary_.items(), key=lambda x: x[1], reverse=True)[:20]
    top_term_names = [term for term, _ in top_terms]

    return {
        "status": "success",
        "model_name": model_name,
        "model_type": req.model_type,
        "text_column": req.text_column,
        "target_column": req.target_column,
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "classes": sorted(list(set(y))),
        "metrics": {
            "accuracy": acc,
            "f1_score": f1,
            "precision": prec,
            "recall": rec
        },
        "top_features": top_term_names,
        "model_path": f"{model_name}.joblib"
    }


@router.post("/predict")
def predict_nlp(req: NLPPredictRequest):
    """Make predictions using a trained NLP pipeline."""
    model_path = os.path.join(MODELS_DIR, f"{req.model_name}.joblib")
    if not os.path.exists(model_path):
        raise HTTPException(status_code=404, detail=f"NLP model '{req.model_name}' not found.")

    pipeline = joblib.load(model_path)
    texts = [str(t) for t in req.texts[:500]]

    try:
        predictions = pipeline.predict(texts).tolist()
        probas = None
        if hasattr(pipeline, "predict_proba"):
            try:
                probas = pipeline.predict_proba(texts).tolist()
            except Exception:
                pass
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {e}")

    results = []
    for i, (text, pred) in enumerate(zip(texts, predictions)):
        entry = {"text": text[:200], "prediction": pred}
        if probas:
            entry["confidence"] = round(max(probas[i]), 4)
        results.append(entry)

    return {"model_name": req.model_name, "predictions": results}


@router.post("/keywords")
def extract_keywords(req: KeywordsRequest):
    """Extract top keywords/terms from a list of texts using TF-IDF scoring."""
    from sklearn.feature_extraction.text import TfidfVectorizer

    texts = [str(t) for t in req.texts if str(t).strip()]
    if not texts:
        raise HTTPException(status_code=400, detail="No valid texts provided.")

    vectorizer = TfidfVectorizer(
        max_features=200,
        ngram_range=(1, 2),
        stop_words="english",
        sublinear_tf=True
    )
    try:
        tfidf_matrix = vectorizer.fit_transform(texts)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Vectorization failed: {e}")

    feature_names = vectorizer.get_feature_names_out()
    mean_scores = tfidf_matrix.mean(axis=0).A1

    top_indices = mean_scores.argsort()[-req.top_n:][::-1]
    keywords = [
        {"keyword": feature_names[i], "score": round(float(mean_scores[i]), 4)}
        for i in top_indices
    ]

    return {
        "total_texts": len(texts),
        "keywords": keywords
    }


@router.post("/analyze-column")
def analyze_text_column(filename: str, text_column: str):
    """Full NLP analysis of a single text column from an uploaded dataset."""
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found.")

    df = pd.read_csv(file_path) if filename.endswith(".csv") else pd.read_excel(file_path)

    if text_column not in df.columns:
        raise HTTPException(status_code=400, detail=f"Column '{text_column}' not found.")

    texts = df[text_column].dropna().astype(str).tolist()

    # Basic text stats
    lengths = [len(t) for t in texts]
    word_counts = [len(t.split()) for t in texts]

    stats = {
        "total_texts": len(texts),
        "avg_char_length": round(np.mean(lengths), 1),
        "max_char_length": int(max(lengths)) if lengths else 0,
        "avg_word_count": round(np.mean(word_counts), 1),
        "max_word_count": int(max(word_counts)) if word_counts else 0,
    }

    # Keyword extraction
    from sklearn.feature_extraction.text import TfidfVectorizer
    try:
        vec = TfidfVectorizer(max_features=100, stop_words="english", ngram_range=(1, 2))
        mat = vec.fit_transform(texts[:1000])
        fnames = vec.get_feature_names_out()
        scores = mat.mean(axis=0).A1
        top_idx = scores.argsort()[-15:][::-1]
        keywords = [{"keyword": fnames[i], "score": round(float(scores[i]), 4)} for i in top_idx]
    except Exception:
        keywords = []

    # Sentiment (sample first 200)
    sentiment_dist = {"positive": 0, "negative": 0, "neutral": 0}
    try:
        from textblob import TextBlob
        for t in texts[:200]:
            pol = TextBlob(t).sentiment.polarity
            if pol > 0.05:
                sentiment_dist["positive"] += 1
            elif pol < -0.05:
                sentiment_dist["negative"] += 1
            else:
                sentiment_dist["neutral"] += 1
    except ImportError:
        sentiment_dist = None

    return {
        "filename": filename,
        "text_column": text_column,
        "text_stats": stats,
        "top_keywords": keywords,
        "sentiment_distribution": sentiment_dist,
        "sample_texts": texts[:5]
    }
