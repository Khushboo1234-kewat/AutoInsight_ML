from fastapi import FastAPI, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import logging
from contextlib import asynccontextmanager

# Import routers from the backend package
from backend.routers import (
    data, train, predict, visualize, compare, recommend,
    history, live_dash, chat,
    optimize, quality, report, versions, nlp, features, deploy
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Setup directories
    dirs = ["uploads", "uploads/engineered", "saved_models", "reports", "deployments"]
    for d in dirs:
        os.makedirs(d, exist_ok=True)
    
    # NLP Data
    try:
        import nltk
        nltk.download("punkt", quiet=True)
        nltk.download("averaged_perceptron_tagger", quiet=True)
        nltk.download("wordnet", quiet=True)
    except:
        pass
    yield

app = FastAPI(
    title="AutoInsight API",
    description="Industry-Level No-Code ML Operations Platform",
    version="3.0.0",
    lifespan=lifespan
)

origins = ["*"] # Broad for local testing

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Auth Mock
auth_router = APIRouter(prefix="/auth", tags=["auth"])
class AuthReq(BaseModel): email: str; password: str
@auth_router.post("/login")
def login(req: AuthReq):
    return {"access_token": "dev-token", "token_type": "bearer", "user": {"name": "Admin", "email": req.email, "role": "admin"}}

# API Router
api = APIRouter(prefix="/api")
api.include_router(auth_router)
api.include_router(data.router)
api.include_router(train.router)
api.include_router(predict.router)
api.include_router(visualize.router)
api.include_router(compare.router)
api.include_router(recommend.router)
api.include_router(history.router)
api.include_router(live_dash.router)
api.include_router(chat.router)
api.include_router(optimize.router)
api.include_router(quality.router)
api.include_router(report.router)
api.include_router(versions.router)
api.include_router(nlp.router)
api.include_router(features.router)
api.include_router(deploy.router)

app.include_router(api)

# Root level mounts for easier discovery
app.include_router(data.router)
app.include_router(optimize.router)
app.include_router(quality.router)

@app.get("/")
def read_root():
    return {"message": "AutoInsight API v3.0 Online", "status": "Ready"}
