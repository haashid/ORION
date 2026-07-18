from fastapi import APIRouter, Depends, HTTPException
from backend.auth.jwt_handler import get_current_user_role
from backend.db.session import get_session
from backend.db.models import ProductionHistory

router = APIRouter()

@router.get("/history/{well_id:path}")
async def get_history(well_id: str, current_user: dict = Depends(get_current_user_role)):
    """
    GET /history/{well_id}
    Requires JWT token.
    Returns production history for a well.
    """
    session = get_session()
    import logging
    log = logging.getLogger(__name__)
    log.info(f"DEBUG: get_history called with well_id={repr(well_id)}")
    history = session.query(ProductionHistory).filter(ProductionHistory.well_id == well_id).order_by(ProductionHistory.date).all()
    log.info(f"DEBUG: found {len(history)} records")
    session.close()
    
    if not history:
        raise HTTPException(status_code=404, detail="No production history found for well")
        
    return {
        "history": [
            {
                "date": str(h.date),
                "oil_rate_bbl_day": h.oil_rate_bbl_day,
                "water_cut_pct": h.water_cut_pct,
                "gas_rate_mscf_day": h.gas_rate_mscf_day,
                "bottomhole_pressure_psi": h.bottomhole_pressure_psi,
            }
            for h in history
        ]
    }
