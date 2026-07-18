"""
backend/main.py
FastAPI application entry point for ORION.
Phase 4: Adds /investigate (SSE) and /voice routers.
"""
import logging
import os

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.routers.auth import router as auth_router
from backend.routers.ask import router as ask_router
from backend.routers.wells import router as wells_router
from backend.routers.history import router as history_router
from backend.routers.vault import router as vault_router
from backend.routers.investigate import router as investigate_router
from backend.routers.voice import router as voice_router
from backend.routers.assets import router as assets_router
from backend.routers.reports import router as reports_router
from backend.routers.admin import router as admin_router
from backend.routers.swarm import router as swarm_router
from backend.routers.field_summary import router as field_summary_router

log = logging.getLogger(__name__)

# ─── App ──────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="ORION — Engineering Decision Intelligence Platform",
    description=(
        "Operational Reasoning Intelligence for Oil & Gas Networks. "
        "Phase 7: Reports, Admin Panel, Persistence, 3D Viewer, CesiumJS Mission Control."
    ),
    version="7.0.0",
)

# CORS: allow the Next.js frontend (port 3000) and any localhost origin during dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers ──────────────────────────────────────────────────────────────────

app.include_router(auth_router, prefix="/api/v1")
app.include_router(ask_router, prefix="/api/v1")
app.include_router(wells_router, prefix="/api/v1")
app.include_router(history_router, prefix="/api/v1")
app.include_router(vault_router, prefix="/api/v1")
app.include_router(investigate_router, prefix="/api/v1")
app.include_router(voice_router, prefix="/api/v1")
app.include_router(assets_router, prefix="/api/v1")
app.include_router(reports_router, prefix="/api/v1")
app.include_router(admin_router, prefix="/api/v1")
app.include_router(swarm_router, prefix="/api/v1")
app.include_router(field_summary_router, prefix="/api/v1")


# ─── Health check ─────────────────────────────────────────────────────────────

@app.get("/health", tags=["infrastructure"])
def health():
    """Liveness probe — returns 200 OK if the app is running."""
    demo_mode = os.environ.get("ORION_DEMO_MODE", "0")
    return {
        "status": "ok",
        "service": "orion-backend",
        "phase": 4,
        "demo_mode": demo_mode == "1",
    }


# ─── Startup event ────────────────────────────────────────────────────────────

@app.on_event("startup")
def on_startup():
    """
    Run migrate_seed.py on startup to create tables and seed reference data.
    Idempotent — safe to run on every container restart.
    """
    log.info("Running migrate_seed on startup…")
    try:
        from backend.db.migrate_seed import run as migrate_and_seed
        migrate_and_seed()
        log.info("migrate_seed complete.")
    except Exception as exc:
        log.error("migrate_seed failed: %s", exc, exc_info=True)
        raise  # fail fast so the container doesn't start with a broken DB


# ─── Entry point ──────────────────────────────────────────────────────────────

if __name__ == "__main__":
    uvicorn.run(
        "backend.main:app",
        host="0.0.0.0",
        port=int(os.getenv("PORT", 8080)),
        reload=False,
        log_level="info",
    )
