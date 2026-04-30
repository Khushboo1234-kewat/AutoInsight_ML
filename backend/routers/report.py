"""
Auto PDF Report Generator
Generates a comprehensive ML report including:
- Dataset summary & health score
- Model performance metrics
- Feature importance
- Charts (as base64 images embedded in PDF)
"""
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse
import pandas as pd
import numpy as np
import os
import json
import time
import warnings
warnings.filterwarnings("ignore")

router = APIRouter(prefix="/report", tags=["report"])

UPLOAD_DIR = "uploads"
REPORTS_DIR = "reports"
HISTORY_FILE = "analysis_history.json"
os.makedirs(REPORTS_DIR, exist_ok=True)


def _load_history():
    if os.path.exists(HISTORY_FILE):
        try:
            with open(HISTORY_FILE) as f:
                return json.load(f)
        except Exception:
            pass
    return []


def _load_df(filename: str) -> pd.DataFrame:
    path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail=f"File '{filename}' not found.")
    return pd.read_csv(path) if filename.endswith(".csv") else pd.read_excel(path)


def _make_bar_chart(labels, values, title, color="#4F8EF7"):
    """Return a matplotlib figure as base64 PNG string."""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import io, base64

    fig, ax = plt.subplots(figsize=(7, 3.5))
    bars = ax.barh(labels[::-1], values[::-1], color=color)
    ax.set_title(title, fontsize=13, fontweight="bold", pad=10)
    ax.set_xlabel("Value")
    for bar, val in zip(bars, values[::-1]):
        ax.text(bar.get_width() + 0.005, bar.get_y() + bar.get_height() / 2,
                f"{val:.3f}", va="center", fontsize=9)
    fig.tight_layout()
    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=110, bbox_inches="tight")
    plt.close(fig)
    buf.seek(0)
    return base64.b64encode(buf.read()).decode()


def _make_hist(series: pd.Series, title: str):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import io, base64

    fig, ax = plt.subplots(figsize=(6, 3))
    ax.hist(series.dropna(), bins=25, color="#7B61FF", edgecolor="white", alpha=0.8)
    ax.set_title(title, fontsize=11, fontweight="bold")
    ax.set_xlabel(series.name)
    ax.set_ylabel("Count")
    fig.tight_layout()
    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=100, bbox_inches="tight")
    plt.close(fig)
    buf.seek(0)
    return base64.b64encode(buf.read()).decode()


def _make_corr_heatmap(df: pd.DataFrame):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import io, base64

    num_df = df.select_dtypes(include=[np.number]).iloc[:, :10]
    if num_df.shape[1] < 2:
        return None
    corr = num_df.corr()
    fig, ax = plt.subplots(figsize=(7, 5))
    im = ax.imshow(corr.values, cmap="coolwarm", vmin=-1, vmax=1)
    ax.set_xticks(range(len(corr.columns)))
    ax.set_yticks(range(len(corr.columns)))
    ax.set_xticklabels(corr.columns, rotation=45, ha="right", fontsize=8)
    ax.set_yticklabels(corr.columns, fontsize=8)
    for i in range(len(corr)):
        for j in range(len(corr.columns)):
            ax.text(j, i, f"{corr.values[i, j]:.2f}", ha="center", va="center",
                    color="white" if abs(corr.values[i, j]) > 0.5 else "black", fontsize=7)
    fig.colorbar(im, ax=ax, shrink=0.8)
    ax.set_title("Correlation Heatmap", fontsize=12, fontweight="bold")
    fig.tight_layout()
    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=100, bbox_inches="tight")
    plt.close(fig)
    buf.seek(0)
    return base64.b64encode(buf.read()).decode()


@router.get("/generate")
def generate_report(filename: str = Query(...), model_run_id: int = Query(None)):
    """
    Generate a full PDF report for a dataset and its latest (or specified) model run.
    Returns the PDF as a downloadable file.
    """
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib import colors
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer,
                                        Table, TableStyle, Image, HRFlowable)
        from reportlab.lib.units import cm
        import io as _io, base64
    except ImportError:
        raise HTTPException(
            status_code=500,
            detail="reportlab not installed. Run: pip install reportlab matplotlib"
        )

    df = _load_df(filename)
    history = _load_history()
    run = None
    if model_run_id is not None:
        run = next((h for h in history if h.get("id") == model_run_id), None)
    elif history:
        # Get latest run for this file
        file_runs = [h for h in history if h.get("filename") == filename]
        run = file_runs[-1] if file_runs else history[-1]

    # ── Compute dataset stats ─────────────────────────────────────────────────
    num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    cat_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
    missing_pct = round(df.isnull().sum().sum() / (df.shape[0] * df.shape[1]) * 100, 2)
    dupes = int(df.duplicated().sum())

    # ── Generate charts ───────────────────────────────────────────────────────
    charts = {}
    corr_b64 = _make_corr_heatmap(df)
    if corr_b64:
        charts["correlation"] = corr_b64

    hist_charts = {}
    for col in num_cols[:4]:
        hist_charts[col] = _make_hist(df[col], f"Distribution: {col}")

    # Feature importance chart (if model run has it)
    fi_chart = None
    if run and run.get("model_type") in ("random_forest", "xgboost", "gradient_boosting"):
        try:
            import joblib
            model_path = os.path.join("saved_models",
                                      f"{run['filename']}_{run['model_type']}.joblib")
            if os.path.exists(model_path):
                model = joblib.load(model_path)
                if hasattr(model, "feature_importances_"):
                    df_clean = df.drop_duplicates()
                    df_clean[num_cols] = df_clean[num_cols].fillna(df_clean[num_cols].mean())
                    for c in cat_cols:
                        if c != run.get("target_column", ""):
                            from sklearn.preprocessing import LabelEncoder
                            df_clean[c] = LabelEncoder().fit_transform(df_clean[c].astype(str))
                    feat_cols = [c for c in df_clean.columns if c != run.get("target_column", "")]
                    importances = model.feature_importances_
                    if len(importances) == len(feat_cols):
                        top_n = 10
                        idx = np.argsort(importances)[-top_n:]
                        fi_chart = _make_bar_chart(
                            [feat_cols[i] for i in idx],
                            [importances[i] for i in idx],
                            "Top Feature Importances", "#10B981"
                        )
        except Exception:
            fi_chart = None

    # ── Build PDF ─────────────────────────────────────────────────────────────
    report_name = f"report_{filename.rsplit('.', 1)[0]}_{int(time.time())}.pdf"
    report_path = os.path.join(REPORTS_DIR, report_name)

    doc = SimpleDocTemplate(report_path, pagesize=A4,
                            rightMargin=2*cm, leftMargin=2*cm,
                            topMargin=2*cm, bottomMargin=2*cm)
    styles = getSampleStyleSheet()
    story = []

    def H1(text):
        return Paragraph(f"<font size='20' color='#1D4ED8'><b>{text}</b></font>", styles["Normal"])

    def H2(text):
        return Paragraph(f"<font size='14' color='#374151'><b>{text}</b></font>", styles["Normal"])

    def Body(text):
        return Paragraph(f"<font size='10' color='#4B5563'>{text}</font>", styles["Normal"])

    def SP(h=0.3):
        return Spacer(1, h*cm)

    def HR():
        return HRFlowable(width="100%", thickness=1, color=colors.HexColor("#E5E7EB"),
                          spaceAfter=6, spaceBefore=6)

    # Title block
    story += [
        SP(0.5),
        H1("📊 AutoInsight ML Engine"),
        SP(0.2),
        Body(f"<b>Dataset:</b> {filename} &nbsp;&nbsp; "
             f"<b>Generated:</b> {time.strftime('%Y-%m-%d %H:%M:%S')}"),
        SP(0.5), HR(), SP(0.3),
    ]

    # 1. Dataset Overview
    story += [H2("1. Dataset Overview"), SP(0.3)]
    overview_data = [
        ["Metric", "Value"],
        ["Total Rows", str(df.shape[0])],
        ["Total Columns", str(df.shape[1])],
        ["Numeric Columns", str(len(num_cols))],
        ["Categorical Columns", str(len(cat_cols))],
        ["Missing Values (%)", f"{missing_pct}%"],
        ["Duplicate Rows", str(dupes)],
    ]
    t = Table(overview_data, colWidths=[8*cm, 8*cm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1D4ED8")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 10),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#F9FAFB"), colors.white]),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
        ("FONTSIZE", (0, 1), (-1, -1), 9),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    story += [t, SP(0.5)]

    # 2. Column Summary
    story += [HR(), H2("2. Column Statistics"), SP(0.3)]
    col_data = [["Column", "Type", "Nulls", "Unique", "Mean/Mode"]]
    for col in df.columns[:20]:
        dtype = str(df[col].dtype)
        nulls = int(df[col].isnull().sum())
        unique = int(df[col].nunique())
        if col in num_cols:
            stat = f"{df[col].mean():.3f}"
        else:
            mode_val = df[col].mode()
            stat = str(mode_val[0]) if len(mode_val) > 0 else "-"
        col_data.append([col[:25], dtype, str(nulls), str(unique), str(stat)[:20]])

    ct = Table(col_data, colWidths=[5*cm, 3*cm, 2.5*cm, 2.5*cm, 3*cm])
    ct.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#7C3AED")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 9),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#F5F3FF"), colors.white]),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#E5E7EB")),
        ("FONTSIZE", (0, 1), (-1, -1), 8),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    story += [ct, SP(0.5)]

    # 3. Model Performance
    if run:
        story += [HR(), H2("3. Model Performance"), SP(0.3)]
        metrics_data = [["Metric", "Value"]]
        metrics_data.append(["Model Type", run.get("model_type", "-")])
        metrics_data.append(["Category", run.get("model_category", "-")])
        metrics_data.append(["Target Column", run.get("target_column", "-")])
        metrics_data.append(["Training Date", run.get("timestamp", "-")[:19]])
        if run.get("accuracy") is not None:
            metrics_data.append(["Accuracy", f"{run['accuracy']:.4f}"])
        if run.get("mse") is not None:
            metrics_data.append(["MSE", f"{run['mse']:.4f}"])
        if run.get("r2") is not None:
            metrics_data.append(["R² Score", f"{run['r2']:.4f}"])
        if run.get("silhouette") is not None:
            metrics_data.append(["Silhouette Score", f"{run['silhouette']:.4f}"])

        mt = Table(metrics_data, colWidths=[8*cm, 8*cm])
        mt.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#059669")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 10),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#ECFDF5"), colors.white]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#D1FAE5")),
            ("FONTSIZE", (0, 1), (-1, -1), 9),
            ("PADDING", (0, 0), (-1, -1), 6),
        ]))
        story += [mt, SP(0.5)]

    # 4. Feature Importance Chart
    if fi_chart:
        story += [HR(), H2("4. Feature Importance"), SP(0.3)]
        img_bytes = _io.BytesIO(base64.b64decode(fi_chart))
        story += [Image(img_bytes, width=14*cm, height=6*cm), SP(0.5)]

    # 5. Distribution Charts
    if hist_charts:
        story += [HR(), H2("5. Feature Distributions"), SP(0.3)]
        for col, b64 in list(hist_charts.items())[:4]:
            try:
                img_bytes = _io.BytesIO(base64.b64decode(b64))
                story += [Body(f"<b>{col}</b>"), Image(img_bytes, width=13*cm, height=4.5*cm), SP(0.3)]
            except Exception:
                pass

    # 6. Correlation Heatmap
    if corr_b64:
        story += [HR(), H2("6. Correlation Heatmap"), SP(0.3)]
        img_bytes = _io.BytesIO(base64.b64decode(corr_b64))
        story += [Image(img_bytes, width=14*cm, height=8.5*cm), SP(0.5)]

    # Footer
    story += [
        HR(),
        Body("Generated by <b>AutoInsight ML Engine</b> — "
             "The No-Code ML Operations Platform"),
        SP(0.2),
        Body(f"Report generated at {time.strftime('%Y-%m-%d %H:%M:%S')} | "
             "© 2024 AutoInsight"),
    ]

    doc.build(story)

    return FileResponse(
        path=report_path,
        media_type="application/pdf",
        filename=report_name,
        headers={"Content-Disposition": f'attachment; filename="{report_name}"'}
    )


@router.get("/list")
def list_reports():
    """List all generated PDF reports."""
    try:
        files = [f for f in os.listdir(REPORTS_DIR) if f.endswith(".pdf")]
        return {"reports": sorted(files, reverse=True)}
    except Exception as e:
        return {"reports": [], "error": str(e)}
