from fastapi import APIRouter, Depends, HTTPException
from backend.auth.jwt_handler import get_current_user_role
from backend.db.session import get_session
from backend.db.models import Well

router = APIRouter()

@router.get("/wells")
async def get_wells(current_user: dict = Depends(get_current_user_role)):
    """
    GET /wells
    Requires JWT token.
    Returns list of wells.
    """
    session = get_session()
    wells = session.query(Well).all()
    session.close()
    
    wells_list = [
        {
            "well_id": w.well_id,
            "field_name": w.field_name,
            "well_type": w.well_type,
            "spud_date": str(w.spud_date) if w.spud_date else None,
            "latitude": w.latitude,
            "longitude": w.longitude,
            "notes": w.notes
        } for w in wells
    ]
    return {"wells": wells_list}
