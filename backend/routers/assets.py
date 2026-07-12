"""
backend/routers/assets.py

GET /api/v1/assets — Returns all wells with coordinates + drone findings per well.
Used by AssetMap.tsx (CesiumJS) to place and color markers on the map.
"""
import logging

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.auth.jwt_handler import get_current_user_role
from backend.db.session import get_session
from backend.db.models import Well, DroneFinding

log = logging.getLogger(__name__)
router = APIRouter()


@router.get("/assets")
def get_assets(current_user: dict = Depends(get_current_user_role)):
    """
    Returns all wells with their coordinates and latest drone finding (if any).
    Used by Mission Control (CesiumJS) to render the asset map.
    """
    session = get_session()
    try:
        wells = session.query(Well).all()

        # Group drone findings by well
        findings = session.query(DroneFinding).all()
        findings_by_well: dict = {}
        for f in findings:
            wid = f.well_or_asset_id
            # Keep the highest-confidence finding per well
            if wid not in findings_by_well or f.confidence > findings_by_well[wid]["confidence"]:
                findings_by_well[wid] = {
                    "finding_type": f.finding_type,
                    "confidence": f.confidence,
                    "finding_id": f.finding_id,
                }

        assets = []
        for w in wells:
            finding = findings_by_well.get(w.well_id)
            assets.append({
                "well_id": w.well_id,
                "field_name": w.field_name,
                "well_type": w.well_type,
                "latitude": w.latitude,
                "longitude": w.longitude,
                "drone_finding": finding,
            })

        return {"assets": assets, "total": len(assets)}
    finally:
        session.close()
