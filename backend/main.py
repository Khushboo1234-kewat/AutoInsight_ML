from fastapi import FastAPI, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from routers import (
    data, train, predict, visualize, compare, recommend,
    history, live_dash, chat,
    # ── New Industry-Level Features ──────────────────
    optimize,    # Hyperparameter optimization (Optuna / GridSearch / RandomSearch)
    quality,     # Dataset quality checker + health score + problem detection
    report,      # Auto PDF report generator
    versions,    # MLflow-like model versioning
    nlp,         # NLP: sentiment, text classification, keyword extraction
    features,    # Auto feature engineering
    deploy,      # One-click model deployment (FastAPI server + Dockerfile)
    recommend_algo,  # Smart algorithm recommendation based on dataset
)

import os
import logging
from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    # ─── Startup: Ensure directories exist ────────────────────────────────
    dirs = ["uploads", "uploads/engineered", "saved_models", "reports", "deployments"]
    for d in dirs:
        os.makedirs(d, exist_ok=True)
    
    # ─── Startup: Download NLP data ──────────────────────────────────────
    try:
        import nltk
        from textblob import TextBlob
        # Silent download of necessary corpora
        nltk.download("punkt", quiet=True)
        nltk.download("averaged_perceptron_tagger", quiet=True)
        nltk.download("brown", quiet=True)
        nltk.download("wordnet", quiet=True)
        # Note: textblob corpora download is usually manual but nltk covers most logic
    except Exception as e:
        print(f"NLP Startup Error (Safe to ignore if offline): {e}")
    
    yield
    # ─── Shutdown: Cleanup if needed ─────────────────────────────────────

app = FastAPI(
    title="AutoInsight API",
    description="Industry-Level No-Code ML Operations Platform",
    version="3.0.0",
    lifespan=lifespan
)

origins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Auth Router (simple mock for development) ─────────────────────────────
auth_router = APIRouter(prefix="/auth", tags=["auth"])

class LoginRequest(BaseModel):
    email: str
    password: str

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str

@auth_router.post("/login")
def login(req: LoginRequest):
    """Simple mock login — accepts any credentials for development."""
    return {
        "access_token": "dev-token-" + req.email.split("@")[0],
        "token_type": "bearer",
        "user": {
            "name": req.email.split("@")[0].title(),
            "email": req.email,
            "role": "user"
        }
    }

@auth_router.post("/register")
def register(req: RegisterRequest):
    """Simple mock register — always succeeds for development."""
    return {
        "message": "Registration successful",
        "user": {
            "name": req.name,
            "email": req.email,
            "role": "user"
        }
    }

# ─── Mount all routers under /api prefix ────────────────────────────────────
api_router = APIRouter(prefix="/api")
api_router.include_router(auth_router)

# ── Core ML Routers ──────────────────────────────────────────────────────────
api_router.include_router(data.router)
api_router.include_router(train.router)
api_router.include_router(predict.router)
api_router.include_router(visualize.router)
api_router.include_router(compare.router)
api_router.include_router(recommend.router)
api_router.include_router(history.router)
api_router.include_router(live_dash.router)
api_router.include_router(chat.router)

# ── New Industry-Level Routers (v3.0) ────────────────────────────────────────
api_router.include_router(optimize.router)    # POST /api/optimize/
api_router.include_router(quality.router)     # GET  /api/quality/check
api_router.include_router(report.router)      # GET  /api/report/generate
api_router.include_router(versions.router)    # GET/POST /api/versions/
api_router.include_router(nlp.router)         # POST /api/nlp/sentiment etc.
api_router.include_router(features.router)    # POST /api/features/engineer
api_router.include_router(deploy.router)      # POST /api/deploy/
api_router.include_router(recommend_algo.router)  # POST /api/algo-recommend/

app.include_router(api_router)

# ── Also mount at root level for direct frontend access ──────────────────────
app.include_router(live_dash.router)
app.include_router(data.router)
app.include_router(optimize.router)
app.include_router(quality.router)
app.include_router(report.router)
app.include_router(versions.router)
app.include_router(nlp.router)
app.include_router(features.router)
app.include_router(deploy.router)
app.include_router(recommend_algo.router)


@app.get("/")
def read_root():
    return {
        "message": "Welcome to AutoInsight ML Engine API",
        "version": "3.0.0",
        "docs": "/docs",
        "features": [
            "Model Training", "Hyperparameter Optimization", "Auto Feature Engineering",
            "NLP Support", "Dataset Quality Checker", "PDF Report Generator",
            "Model Versioning", "One-Click Deployment", "Live Dashboard"
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

