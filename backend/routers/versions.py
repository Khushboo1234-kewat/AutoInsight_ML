"""
Model Versioning System (MLflow-like)
- Tracks every model version with full metadata
- Compare versions side-by-side
- Rollback / set active version
- Version tagging and notes
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import os
import json
import time
import shutil

router = APIRouter(prefix="/versions", tags=["versions"])

MODELS_DIR = "saved_models"
VERSIONS_FILE = "model_versions.json"
os.makedirs(MODELS_DIR, exist_ok=True)


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _load_registry() -> list:
    if os.path.exists(VERSIONS_FILE):
        try:
            with open(VERSIONS_FILE) as f:
                return json.load(f)
        except Exception:
            pass
    return []


def _save_registry(registry: list):
    with open(VERSIONS_FILE, "w") as f:
        json.dump(registry, f, indent=2)


def _next_version(registry: list, model_name: str) -> str:
    versions = [r["version"] for r in registry if r["model_name"] == model_name]
    if not versions:
        return "v1"
    nums = []
    for v in versions:
        try:
            nums.append(int(v[1:]))
        except Exception:
            pass
    return f"v{max(nums) + 1}" if nums else "v1"


# ─── Models ───────────────────────────────────────────────────────────────────

class RegisterVersionRequest(BaseModel):
    model_name: str         # logical name, e.g. "insurance_rf"
    filename: str           # dataset file
    model_type: str
    model_path: str         # path to .joblib file in saved_models/
    task_type: str          # classification | regression | clustering
    target_column: str = ""
    metrics: dict = {}
    hyperparams: dict = {}
    notes: str = ""
    tags: list = []
    model_config = {"protected_namespaces": ()}


class UpdateVersionRequest(BaseModel):
    notes: Optional[str] = None
    tags: Optional[list] = None
    is_active: Optional[bool] = None


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/register")
def register_version(req: RegisterVersionRequest):
    """Register a new model version in the versioning system."""
    registry = _load_registry()
    version = _next_version(registry, req.model_name)

    # If setting active, deactivate previous active for same model_name
    for r in registry:
        if r["model_name"] == req.model_name and r.get("is_active"):
            r["is_active"] = False

    entry = {
        "id": len(registry) + 1,
        "model_name": req.model_name,
        "version": version,
        "filename": req.filename,
        "model_type": req.model_type,
        "model_path": req.model_path,
        "task_type": req.task_type,
        "target_column": req.target_column,
        "metrics": req.metrics,
        "hyperparams": req.hyperparams,
        "notes": req.notes,
        "tags": req.tags,
        "is_active": True,
        "registered_at": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "status": "registered"
    }
    registry.append(entry)
    _save_registry(registry)
    return {"status": "registered", "version": version, "entry": entry}


@router.get("/list")
def list_versions(model_name: Optional[str] = None):
    """List all versions, optionally filtered by model_name."""
    registry = _load_registry()
    if model_name:
        registry = [r for r in registry if r["model_name"] == model_name]
    return {"total": len(registry), "versions": sorted(registry, key=lambda x: x["id"], reverse=True)}


@router.get("/compare")
def compare_versions(v1_id: int, v2_id: int):
    """Compare two model versions side-by-side."""
    registry = _load_registry()
    v1 = next((r for r in registry if r["id"] == v1_id), None)
    v2 = next((r for r in registry if r["id"] == v2_id), None)

    if not v1 or not v2:
        raise HTTPException(status_code=404, detail="One or both versions not found.")

    def _diff_metrics(m1: dict, m2: dict):
        all_keys = set(m1) | set(m2)
        diffs = {}
        for k in all_keys:
            val1 = m1.get(k)
            val2 = m2.get(k)
            if isinstance(val1, (int, float)) and isinstance(val2, (int, float)):
                delta = round(float(val2) - float(val1), 4)
                diffs[k] = {
                    "v1": val1, "v2": val2,
                    "delta": delta,
                    "improved": delta > 0
                }
            else:
                diffs[k] = {"v1": val1, "v2": val2, "delta": None, "improved": None}
        return diffs

    return {
        "v1": v1,
        "v2": v2,
        "metric_comparison": _diff_metrics(v1.get("metrics", {}), v2.get("metrics", {})),
        "same_model_type": v1["model_type"] == v2["model_type"],
        "same_dataset": v1["filename"] == v2["filename"],
    }


@router.post("/{version_id}/rollback")
def rollback_version(version_id: int):
    """Set a specific version as the active (deployed) model."""
    registry = _load_registry()
    target = next((r for r in registry if r["id"] == version_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Version not found.")

    # Deactivate all versions of this model_name
    for r in registry:
        if r["model_name"] == target["model_name"]:
            r["is_active"] = False

    # Activate the target
    target["is_active"] = True
    target["status"] = "active"
    _save_registry(registry)

    return {
        "status": "rolled_back",
        "active_version": target["version"],
        "model_name": target["model_name"],
        "model_path": target["model_path"]
    }


@router.patch("/{version_id}")
def update_version(version_id: int, req: UpdateVersionRequest):
    """Update notes, tags, or active status of a version."""
    registry = _load_registry()
    target = next((r for r in registry if r["id"] == version_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Version not found.")

    if req.notes is not None:
        target["notes"] = req.notes
    if req.tags is not None:
        target["tags"] = req.tags
    if req.is_active is not None:
        target["is_active"] = req.is_active

    _save_registry(registry)
    return {"status": "updated", "version": target}


@router.delete("/{version_id}")
def delete_version(version_id: int, delete_file: bool = False):
    """Delete a version from the registry (optionally delete the model file)."""
    registry = _load_registry()
    target = next((r for r in registry if r["id"] == version_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Version not found.")

    if delete_file and target.get("model_path"):
        path = os.path.join(MODELS_DIR, target["model_path"])
        if os.path.exists(path):
            os.remove(path)

    registry = [r for r in registry if r["id"] != version_id]
    _save_registry(registry)
    return {"status": "deleted", "version_id": version_id}


@router.get("/active/{model_name}")
def get_active_version(model_name: str):
    """Get the currently active version of a model."""
    registry = _load_registry()
    active = next((r for r in registry if r["model_name"] == model_name and r.get("is_active")), None)
    if not active:
        # Return latest if no active flag set
        versions = [r for r in registry if r["model_name"] == model_name]
        active = max(versions, key=lambda x: x["id"]) if versions else None

    if not active:
        raise HTTPException(status_code=404, detail=f"No versions found for model '{model_name}'.")
    return active
