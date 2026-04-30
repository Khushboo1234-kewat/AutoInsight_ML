<div align="center">

# 🤖 AutoInsight ML Engine — v3.0

### *Industry-Level No-Code Machine Learning Operations Platform*

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI_3.0-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React_18-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB-47A248?style=for-the-badge&logo=mongodb)](https://www.mongodb.com/)
[![Optuna](https://img.shields.io/badge/Optimization-Optuna-6935D3?style=for-the-badge)](https://optuna.org/)
[![scikit-learn](https://img.shields.io/badge/ML-scikit--learn-F7931E?style=for-the-badge&logo=scikit-learn)](https://scikit-learn.org/)

> Upload data → Auto-Engineer Features → Train & Optimize → Deploy → Monitor
> **No code required. Industry-level output.**

</div>

---

## 📖 Table of Contents

1. [Project Overview](#-project-overview)
2. [What's New in v3.0](#-whats-new-in-v30)
3. [Architecture](#-architecture)
4. [Tech Stack](#-tech-stack)
5. [Complete Feature List (A–Z)](#-complete-feature-list-az)
6. [ML Algorithms Supported](#-ml-algorithms-supported)
7. [New v3.0 API Endpoints](#-new-v30-api-endpoints)
8. [All API Endpoints Reference](#-all-api-endpoints-reference)
9. [Frontend Services](#-frontend-services)
10. [Data Pipeline (Enhanced)](#-data-pipeline-enhanced)
11. [Hyperparameter Optimization](#-hyperparameter-optimization)
12. [Auto Feature Engineering](#-auto-feature-engineering)
13. [Dataset Quality Checker](#-dataset-quality-checker)
14. [NLP Support](#-nlp-support)
15. [Model Versioning](#-model-versioning)
16. [One-Click Deployment](#-one-click-deployment)
17. [PDF Report Generator](#-pdf-report-generator)
18. [Live Dashboard & Monitoring](#-live-dashboard--monitoring)
19. [Explainable AI (XAI)](#-explainable-ai-xai)
20. [Project Structure](#-project-structure)
21. [Installation & Setup](#-installation--setup)
22. [Running the Application](#-running-the-application)

---

## 🌟 Project Overview

**AutoInsight ML Engine v3.0** is a production-grade, end-to-end Machine Learning Operations (MLOps) platform. It now rivals commercial tools like DataRobot, H2O.ai, and Google AutoML — but runs completely on your machine.

### Complete Automated ML Lifecycle

```
Upload → Quality Check → Feature Engineering → Optimize → Train
  → Evaluate → Explain → Version → Deploy → Monitor → Report
```

### Key Value Propositions

| Feature | Description |
|---|---|
| 🧠 **Auto-ML Pipeline** | One-click full pipeline from raw data to deployed model |
| ⚡ **Optuna Optimization** | Bayesian hyperparameter search — finds best params automatically |
| 🔧 **Feature Engineering** | Creates polynomial, log, interaction & date features automatically |
| 📋 **Quality Health Score** | Scores dataset 0–100, detects imbalance, NLP, time-series |
| 📊 **PDF Reports** | Generates full PDF with charts, metrics, and data summary |
| 🗃️ **Model Versioning** | Register v1/v2/v3, compare, rollback — like MLflow |
| 🚀 **One-Click Deploy** | Exports FastAPI server + Dockerfile for any trained model |
| 💬 **NLP Support** | Sentiment analysis, text classification, keyword extraction |

---

## 🆕 What's New in v3.0

### Priority Features Added

| # | Feature | Router | Status |
|---|---|---|---|
| 1 | **Hyperparameter Optimization** (Optuna + GridSearch + RandomSearch) | `/optimize` | ✅ Live |
| 2 | **Auto Feature Engineering** (Polynomial, Log, Date, Interactions, TF-IDF) | `/features` | ✅ Live |
| 3 | **Dataset Quality Checker** (Health Score 0–100, problem detection) | `/quality` | ✅ Live |
| 4 | **NLP Support** (Sentiment, TF-IDF Classifier, Keywords) | `/nlp` | ✅ Live |
| 5 | **Model Versioning System** (Register/Compare/Rollback) | `/versions` | ✅ Live |
| 6 | **One-Click Model Deployment** (FastAPI server + Dockerfile export) | `/deploy` | ✅ Live |
| 7 | **Auto PDF Report Generator** (Charts + metrics embedded in PDF) | `/report` | ✅ Live |
| 8 | **Auto Problem Detection** (Imbalance, time-series, outliers, NLP data) | `/quality` | ✅ Live |

### New Frontend Services Added

- `optimizeService.js` — Hyperparameter optimization API client
- `qualityService.js` — Dataset quality checker API client
- `reportService.js` — PDF download trigger with filename handling
- `versionsService.js` — Model versioning CRUD client
- `nlpService.js` — Full NLP operations client
- `featuresService.js` — Feature engineering API client
- `deployService.js` — Deployment management client

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                        React Frontend (v3.0)                         │
│  Auth │ Data │ Model │ Optimize │ NLP │ Deploy │ Versions │ Reports  │
│              Redux Store + 12 Service Modules                        │
└──────────────────────────┬───────────────────────────────────────────┘
                           │ HTTP REST + WebSocket
┌──────────────────────────▼───────────────────────────────────────────┐
│              FastAPI Backend v3.0  (Port 8000)                       │
│                                                                      │
│  /data  /train  /predict  /optimize  /quality  /features             │
│  /nlp   /report /versions /deploy   /live-dash /compare              │
│  /visualize  /recommend  /history   /chat  /auth                     │
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                 ML Pipeline Core                             │    │
│  │  Preprocessing → Feature Eng → HPO → Training → Evaluation  │    │
│  │  → Explainability → Versioning → Deployment → Monitoring     │    │
│  └─────────────────────────────────────────────────────────────┘    │
└──────────────┬──────────────────────────────────────────────────────┘
               │
   ┌───────────┼────────────┬───────────────┬──────────────┐
   │           │            │               │              │
┌──▼───┐  ┌───▼────┐  ┌────▼────┐  ┌──────▼──────┐ ┌────▼─────┐
│Mongo │  │Uploads │  │ Models  │  │ Deployments │ │ Reports  │
│  DB  │  │  Dir   │  │ (.joblib│  │(server.py + │ │  (.pdf)  │
│      │  │        │  │  files) │  │ Dockerfile) │ │          │
└──────┘  └────────┘  └─────────┘  └─────────────┘ └──────────┘
```

---

## 🛠️ Tech Stack

### Backend

| Technology | Role | Version |
|---|---|---|
| **FastAPI** | Async REST API framework | 0.111 |
| **Python** | Core language | 3.10+ |
| **scikit-learn** | Classification, Regression, Clustering | 1.4.2 |
| **XGBoost** | Gradient boosted trees | 2.0.3 |
| **Optuna** | Bayesian hyperparameter optimization | 3.6.1 |
| **TextBlob** | Sentiment analysis | 0.18.0 |
| **NLTK** | NLP utilities | 3.8.1 |
| **SHAP** | Explainable AI | 0.45.0 |
| **ReportLab** | PDF generation | 4.1.0 |
| **Matplotlib** | Chart rendering for PDF | 3.8.4 |
| **pandas / NumPy** | Data manipulation | 2.2.1 / 1.26.4 |
| **psutil** | System resource monitoring | 5.9.8 |
| **MongoDB + Motor** | Async NoSQL database | 3.3.2 |
| **python-jose** | JWT authentication | 3.3.0 |
| **joblib** | Model serialization | 1.3.2 |
| **Uvicorn** | ASGI server | 0.29.0 |

### Frontend

| Technology | Role |
|---|---|
| **React 18** | Component-based UI |
| **Redux Toolkit** | Global state (authSlice, dataSlice, modelSlice) |
| **React Router v6** | Client-side routing |
| **Framer Motion** | Premium animations |
| **Recharts** | Interactive performance charts |
| **Axios** | HTTP client (12 service modules) |
| **Lucide React** | Modern icon library |
| **Tailwind CSS** | Styling |

---

## 🗂️ Complete Feature List (A–Z)

### A — Authentication & User Management
- JWT-based login/register with secure token storage
- Customizable user profiles with avatar and session tracking
- Protected routes for all internal pages

### B — Bento-Box Dashboard
- Responsive KPI grid: datasets, trained models, recent activity
- Quick-access tiles to every workflow stage

### C — Chatbot Assistant (ML-GPT)
- Conversational AI integrated in the sidebar
- Context-aware answers about data, models, and metrics

### D — Data Upload & Management
- CSV, Excel (.xlsx, .xls), JSON upload support
- Drag-and-drop interface with instant preview (first 50 rows)
- Column type inspector, null counts, unique value analysis

### E — Explainable AI (XAI)
- **SHAP Values** — per-prediction feature attribution
- **Feature Importance** — ranked visual bar chart
- Works with tree-based models (Random Forest, XGBoost, GBM)

### F — Feature Engineering (Auto) ⭐ NEW
- **Polynomial Features** — degree-2 expansion of top-N numeric columns
- **Date Decomposition** — auto-detects date columns → year/month/day/weekday/hour
- **Log Transform** — applied to right-skewed columns (skewness > 1)
- **Interaction Terms** — pairwise products of top-N features
- **Equal-Frequency Binning** — discretize continuous features
- **TF-IDF Vectorization** — converts text columns to numeric features
- Saves enriched dataset as `{filename}_engineered.csv`

### G — Graphical Visualization
- Correlation heatmaps, histograms, box plots, scatter plots
- Model performance curves (accuracy, loss)
- SHAP waterfall and bar plots

### H — Hyperparameter Optimization ⭐ NEW
- **Optuna (Bayesian)** — most powerful, automatically explores promising regions
- **Grid Search** — exhaustive search over a parameter grid
- **Random Search** — fast random sampling of parameter space
- Supports: Random Forest, XGBoost, Logistic Regression, SVM, GBM, Ridge, Lasso
- Returns: best_params, cv_best_score, test_metrics, full trial history for charting
- Saves optimized model as `{filename}_{model}_optimized.joblib`

### I — Inference & Prediction Engine
- Single-row prediction via REST API
- Batch prediction from CSV upload
- Predictions from both standard and optimized models

### L — Live Insight Dashboard
- Real-time CPU %, Memory %, Disk % monitoring
- Per-column histograms, box plots, scatter, correlation matrix
- Perfect Fit model auto-selection with head-to-head comparison

### M — Model Marketplace (17+ Algorithms)
See [ML Algorithms Supported](#-ml-algorithms-supported) below.

### N — NLP Support ⭐ NEW
- **Auto Text Column Detection** — identifies long-text columns in any dataset
- **Sentiment Analysis** — TextBlob polarity/subjectivity with positive/negative/neutral labels
- **TF-IDF Text Classifier** — train Logistic Regression, Naive Bayes, or SVM on text data
- **Keyword Extraction** — TF-IDF top-N keyword scorer across a corpus
- **Full Column Analysis** — text stats + keywords + sentiment in one call

### O — Optimization (HPO) ⭐ NEW
See **H — Hyperparameter Optimization** above.

### P — PDF Report Generator ⭐ NEW
- Full auto-generated PDF report includes:
  - Title block with dataset name and timestamp
  - Dataset overview table (rows, columns, nulls, duplicates)
  - Per-column statistics table
  - Model performance metrics (accuracy, F1, R², RMSE)
  - Feature importance bar chart (embedded image)
  - Distribution histograms per numeric column
  - Correlation heatmap
- Downloadable via `GET /report/generate?filename=...`

### Q — Quality Checker ⭐ NEW
- **Health Score 0–100** with letter grade (A / B / C / D / F)
- **Missing data analysis** — per-column null count and percentage
- **Class imbalance detection** — imbalance ratio with SMOTE recommendation
- **Outlier analysis** — IQR-based, severity flags per column
- **Time-series detection** — auto-identifies date columns
- **NLP data detection** — flags long-text columns
- **Smart recommendations** — actionable fix list per problem found

### R — Recommendation Engine
- Auto-determines classification vs regression vs clustering from data
- Suggests target column and best algorithm match

### S — Seamless UI/UX
- Premium blue/pink/yellow/green theme with glassmorphism cards
- Dark/light mode toggle
- Framer Motion page and section animations
- Fully responsive (desktop, tablet, mobile)

### T — Tracking & Model Monitoring
- Drift detection, latency, error rate tracking
- Centralized logs in `backend/logs/`

### V — Model Versioning System ⭐ NEW
- Register a model as v1, v2, v3… with full metadata
- Compare any two versions side-by-side (metric diff, delta, improved flag)
- **Rollback** — set any past version as the active deployed model
- Update notes and tags on any version
- Stored in `model_versions.json`

### W — One-Click Model Deployment ⭐ NEW
- **Auto-generates** a complete FastAPI server script (`server.py`)
- Includes `/predict`, `/predict/batch`, and `/health` endpoints
- **Auto-generates Dockerfile** for container packaging
- **Auto-generates `requirements.txt`** for the deployed service
- Generates a deployment manifest with Docker build/run commands
- All files saved under `deployments/{deploy_id}/`

---

## 🤖 ML Algorithms Supported

### Classification (8 models)
| Model | Optimizable with HPO |
|---|---|
| Logistic Regression | ✅ |
| SVM (Support Vector Machine) | ✅ |
| Random Forest Classifier | ✅ |
| XGBoost Classifier | ✅ |
| Naive Bayes (Gaussian) | — |
| K-Nearest Neighbors (KNN) | — |
| Decision Tree | — |
| Gradient Boosting Classifier | ✅ |

### Regression (6 models)
| Model | Optimizable with HPO |
|---|---|
| Linear Regression | — |
| Ridge Regression | ✅ |
| Lasso Regression | ✅ |
| XGBoost Regressor | ✅ |
| Random Forest Regressor | ✅ |
| Gradient Boosting Regressor | ✅ |

### Clustering (3 models)
| Model | Key Params |
|---|---|
| K-Means | `n_clusters` |
| DBSCAN | `eps`, `min_samples` |
| Hierarchical | `n_clusters` |

### NLP — Text Classification (3 models)
| Model | Notes |
|---|---|
| Logistic Regression + TF-IDF | Best general accuracy |
| Naive Bayes + TF-IDF | Fastest, good baseline |
| LinearSVC + TF-IDF | Best for high-dimensional text |

---

## 🔌 New v3.0 API Endpoints

### Hyperparameter Optimization (`/optimize`)
```
POST   /optimize/                Run HPO (Optuna/Grid/Random)
       Body: { filename, target_column, model_type, method, n_trials, cv_folds }
GET    /optimize/supported-models  List optimizable models and methods
```

### Dataset Quality (`/quality`)
```
GET    /quality/check?filename=&target_column=
       Returns: health_score(0-100), grade, deductions, outliers,
                imbalance, time_series, nlp_detection, recommendations
```

### PDF Reports (`/report`)
```
GET    /report/generate?filename=&model_run_id=
       Returns: PDF file (application/pdf) as download
GET    /report/list
       Returns: list of previously generated PDFs
```

### Model Versioning (`/versions`)
```
POST   /versions/register          Register a new model version
GET    /versions/list              List all versions
GET    /versions/compare?v1_id=&v2_id=   Side-by-side diff
POST   /versions/{id}/rollback     Set version as active
PATCH  /versions/{id}              Update notes/tags
DELETE /versions/{id}              Remove version
GET    /versions/active/{model_name}    Get active version
```

### NLP (`/nlp`)
```
POST   /nlp/detect-text-columns    Auto-detect NLP columns
POST   /nlp/sentiment              Batch sentiment analysis
POST   /nlp/train-classifier       Train TF-IDF text classifier
POST   /nlp/predict                Predict with saved NLP model
POST   /nlp/keywords               Extract top keywords
POST   /nlp/analyze-column         Full column analysis
```

### Feature Engineering (`/features`)
```
POST   /features/engineer          Auto-engineer features
       Body: { filename, enable_polynomial, enable_date_decompose,
              enable_log_transform, enable_binning, enable_interactions,
              enable_tfidf, ... }
GET    /features/preview?filename= Preview enriched dataset
```

### Deployment (`/deploy`)
```
POST   /deploy/                    Deploy model → generate server.py + Dockerfile
GET    /deploy/list                List all deployments
GET    /deploy/{id}/manifest       Get deployment manifest
GET    /deploy/{id}/dockerfile     Get Dockerfile content
GET    /deploy/{id}/server-code    Get server.py content
DELETE /deploy/{id}                Remove deployment
```

---

## 📡 All API Endpoints Reference

| Router | Prefix | Description |
|---|---|---|
| Auth | `/auth` | Login, register |
| Data | `/data` | Upload, preview columns |
| Train | `/train` | Supervised + unsupervised training |
| Predict | `/predict` | Single + batch inference |
| Optimize | `/optimize` | HPO (Optuna / Grid / Random) |
| Quality | `/quality` | Dataset health scoring |
| Features | `/features` | Auto feature engineering |
| NLP | `/nlp` | Sentiment, classification, keywords |
| Report | `/report` | PDF report generation |
| Versions | `/versions` | Model versioning CRUD |
| Deploy | `/deploy` | One-click deployment |
| Compare | `/compare` | Multi-model comparison |
| Live Dash | `/live-dash` | Real-time monitoring |
| Visualize | `/visualize` | Chart data |
| Recommend | `/recommend` | Algorithm recommendations |
| History | `/history` | Training run logs |
| Chat | `/chat` | AI chatbot |

---

## 🧩 Frontend Services

All in `frontend/src/services/`:

| File | Endpoints Covered |
|---|---|
| `dataService.js` | `/data/upload`, `/data/preview`, `/data/list` |
| `modelService.js` | `/train/`, `/predict/` |
| `optimizeService.js` | `/optimize/`, `/optimize/supported-models` |
| `qualityService.js` | `/quality/check` |
| `reportService.js` | `/report/generate` (download), `/report/list` |
| `versionsService.js` | Full `/versions/` CRUD |
| `nlpService.js` | All `/nlp/` endpoints |
| `featuresService.js` | `/features/engineer`, `/features/preview` |
| `deployService.js` | Full `/deploy/` CRUD |
| `chatService.js` | `/chat/` |

---

## 🔄 Data Pipeline (Enhanced v3.0)

```
1. UPLOAD           → CSV / Excel / JSON to /uploads
2. QUALITY CHECK    → Health Score, problem detection, smart recommendations
3. FEATURE ENG.     → Polynomial, log, interactions, date decompose, TF-IDF
4. CLEAN & ENCODE   → Nulls imputed, duplicates removed, labels encoded
5. OPTIMIZE (HPO)   → Optuna / GridSearch / RandomSearch for best params
6. TRAIN            → Best model trained on 80% split
7. EVALUATE         → Accuracy/F1/R²/RMSE on 20% test set
8. EXPLAIN          → SHAP values + feature importance
9. VERSION          → Registered as v1/v2/v3 with full metadata
10. REPORT          → PDF auto-generated with all metrics + charts
11. DEPLOY          → server.py + Dockerfile exported
12. MONITOR         → Live CPU/RAM, drift detection, error tracking
```

---

## ⚙️ Hyperparameter Optimization

```
POST /optimize/
{
  "filename": "insurance_data.csv",
  "target_column": "charges",
  "model_type": "xgboost",
  "method": "optuna",       ← "optuna" | "grid" | "random"
  "n_trials": 50,           ← Optuna trials (more = better)
  "cv_folds": 3
}
```

**Response includes:**
- `best_params` — optimal hyperparameters found
- `cv_best_score` — cross-validation score with best params
- `test_metrics` — accuracy/F1 or R²/RMSE on held-out test set
- `optimization_time_s` — total time taken
- `trials` — array of 20 trial steps for charting optimization progress
- `model_path` — saved optimized model file

---

## 🔧 Auto Feature Engineering

```
POST /features/engineer
{
  "filename": "sales_data.csv",
  "target_column": "revenue",
  "enable_polynomial": true,
  "polynomial_degree": 2,
  "poly_top_n": 5,
  "enable_date_decompose": true,
  "enable_log_transform": true,
  "enable_binning": true,
  "bins": 5,
  "enable_interactions": true,
  "interaction_top_n": 4,
  "enable_tfidf": false
}
```

**Response includes:**
- `original_shape` / `new_shape` — before and after dimensions
- `total_new_features` — count of features created
- `new_feature_breakdown` — count per engineering type
- `enriched_filename` — use this for training instead of original file
- `preview` — first 5 rows of enriched dataset

---

## 📋 Dataset Quality Checker

```
GET /quality/check?filename=insurance_data.csv&target_column=charges
```

**Health Score Deduction Rules:**

| Issue | Points Deducted |
|---|---|
| Missing values > 30% | −25 |
| Missing values > 10% | −12 |
| Duplicate rows > 20% | −15 |
| Severe class imbalance (ratio > 10) | −20 |
| Outlier rate > 10% | −15 |
| Dataset < 100 rows | −15 |

**Grade Scale:** A (85–100) · B (70–84) · C (55–69) · D (40–54) · F (<40)

---

## 💬 NLP Support

```
# 1. Detect text columns
POST /nlp/detect-text-columns?filename=reviews.csv

# 2. Sentiment analysis
POST /nlp/sentiment
{ "texts": ["Great product!", "Terrible experience."] }

# 3. Train classifier
POST /nlp/train-classifier
{
  "filename": "reviews.csv",
  "text_column": "review_text",
  "target_column": "sentiment_label",
  "model_type": "logistic_regression"
}

# 4. Keyword extraction
POST /nlp/keywords
{ "texts": [...], "top_n": 15 }
```

---

## 🗃️ Model Versioning

```
# Register
POST /versions/register
{ "model_name": "insurance-rf", "version": "v2",
  "model_path": "..._random_forest.joblib",
  "metrics": {"accuracy": 0.91, "f1_score": 0.89}, ... }

# Compare v1 vs v3
GET /versions/compare?v1_id=1&v2_id=3

# Rollback to v1
POST /versions/1/rollback
```

---

## 🚀 One-Click Deployment

```
POST /deploy/
{
  "model_path": "insurance_data.csv_random_forest.joblib",
  "model_name": "insurance-predictor",
  "task_type": "regression",
  "feature_columns": ["age", "bmi", "children", "smoker"],
  "description": "Predicts insurance charges"
}
```

**Output files generated in `deployments/{deploy_id}/`:**
- `server.py` — complete FastAPI server with `/predict`, `/predict/batch`, `/health`
- `Dockerfile` — container build file
- `requirements.txt` — pinned dependencies
- `manifest.json` — deploy metadata + run commands

**Run locally:**
```bash
cd deployments/{deploy_id}
uvicorn server:app --host 0.0.0.0 --port 8080
```

**Docker deploy:**
```bash
docker build -t insurance-predictor deployments/{deploy_id}
docker run -p 8080:8080 insurance-predictor
```

---

## 📊 PDF Report Generator

```
GET /report/generate?filename=insurance_data.csv
```

**PDF Sections:**
1. Title block (dataset name + generation timestamp)
2. Dataset overview table (rows, columns, nulls %, duplicates)
3. Per-column statistics (dtype, null count, unique values, mean/mode)
4. Model performance table (accuracy, F1, R², RMSE, training date)
5. Feature importance bar chart (top 10 features)
6. Distribution histograms (up to 4 numeric columns)
7. Correlation heatmap (up to 10×10)
8. Footer with platform branding

---

## 📁 Project Structure

```
ml_engine_project/
│
├── backend/
│   ├── main.py                     # FastAPI app v3.0 — all 17 routers
│   ├── requirements.txt            # All Python dependencies
│   ├── routers/
│   │   ├── data.py                 # Dataset upload + preview
│   │   ├── train.py                # Model training (all types)
│   │   ├── predict.py              # Inference
│   │   ├── optimize.py             # ⭐ HPO — Optuna/Grid/Random
│   │   ├── quality.py              # ⭐ Quality checker + health score
│   │   ├── report.py               # ⭐ PDF report generator
│   │   ├── versions.py             # ⭐ Model versioning
│   │   ├── nlp.py                  # ⭐ NLP support
│   │   ├── features.py             # ⭐ Auto feature engineering
│   │   ├── deploy.py               # ⭐ One-click deployment
│   │   ├── live_dash.py            # Live monitoring + model comparison
│   │   ├── compare.py              # Multi-model benchmarking
│   │   ├── visualize.py            # Chart data
│   │   ├── recommend.py            # Algorithm recommendations
│   │   ├── history.py              # Training history
│   │   └── chat.py                 # AI chatbot
│   ├── saved_models/               # .joblib files
│   ├── uploads/
│   │   └── engineered/             # Auto-engineered CSV files
│   ├── reports/                    # Generated PDF files
│   ├── deployments/                # Generated server.py + Dockerfiles
│   └── logs/
│
├── frontend/
│   └── src/
│       ├── services/
│       │   ├── dataService.js
│       │   ├── modelService.js
│       │   ├── optimizeService.js  # ⭐ NEW
│       │   ├── qualityService.js   # ⭐ NEW
│       │   ├── reportService.js    # ⭐ NEW
│       │   ├── versionsService.js  # ⭐ NEW
│       │   ├── nlpService.js       # ⭐ NEW
│       │   ├── featuresService.js  # ⭐ NEW
│       │   ├── deployService.js    # ⭐ NEW
│       │   └── chatService.js
│       ├── store/
│       │   ├── authSlice.js
│       │   ├── dataSlice.js
│       │   └── modelSlice.js
│       └── pages/ (Auth, Dashboard, Data, Model, Prediction,
│                   Analytics, Explainability, Monitoring,
│                   History, Settings, Landing)
│
├── models/
│   ├── classification/
│   ├── regression/
│   └── clustering/
├── preprocessing/
├── explainability/
├── monitoring/
├── model_versions.json             # ⭐ Version registry
├── analysis_history.json           # Training run log
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- MongoDB (local or Atlas)

### 1. Clone & Enter Project
```bash
git clone <repository-url>
cd ml_engine_project
```

### 2. Backend Setup
```bash
cd backend

python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS/Linux

pip install -r requirements.txt

# Download TextBlob corpora for NLP
python -m textblob.download_corpora
```

### 3. Frontend Setup
```bash
cd frontend
npm install
```

### 4. Environment Variables

`backend/.env`:
```env
MONGODB_URL=mongodb://localhost:27017
DB_NAME=autoinsight
SECRET_KEY=your-super-secret-jwt-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
UPLOAD_DIR=uploads
MODELS_DIR=saved_models
```

`frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:8000
```

---

## 🚀 Running the Application

### Start Backend
```bash
cd backend
.venv\Scripts\activate
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

- API: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### Start Frontend
```bash
cd frontend
npm run dev
```

- Web App: `http://localhost:5173`

---

## 🏆 Platform Comparison

| Feature | AutoInsight v3.0 | DataRobot | H2O.ai |
|---|---|---|---|
| No-code ML | ✅ | ✅ | ✅ |
| Hyperparameter Optimization | ✅ Optuna | ✅ | ✅ |
| Auto Feature Engineering | ✅ | ✅ | Partial |
| NLP Support | ✅ | ✅ | ✅ |
| PDF Report Export | ✅ | ✅ | Partial |
| Model Versioning | ✅ | ✅ | ✅ |
| One-Click Deployment | ✅ Docker + FastAPI | ✅ | ✅ |
| Dataset Quality Score | ✅ 0–100 Grade | Partial | Partial |
| Open Source / Free | ✅ **100% Free** | ❌ Paid | ❌ Paid |
| Runs Locally | ✅ **Yes** | ❌ Cloud only | Partial |

---

<div align="center">

**AutoInsight ML Engine v3.0**
*From Academic Project → Industry-Level MLOps Platform*

Built with FastAPI · React · Optuna · scikit-learn · MongoDB · ReportLab

© 2024 AutoInsight. All rights reserved.

</div>
