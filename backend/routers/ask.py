from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional

from backend.auth.jwt_handler import get_current_user_role
from backend.planner.planner_service import handle_query

router = APIRouter()

class AskRequest(BaseModel):
    question: str
    well_id: Optional[str] = None
    model_override: Optional[str] = None

@router.post("/ask")
async def ask_question(request: AskRequest, current_user: dict = Depends(get_current_user_role)):
    """
    POST /ask
    Requires JWT token.
    """
    role = current_user.get("role")
    is_admin = current_user.get("is_admin", False)
    
    if not role:
        raise HTTPException(status_code=401, detail="Invalid token: missing role")
        
    result = handle_query(
        role_name=role,
        question=request.question,
        well_id=request.well_id,
        is_admin=is_admin,
        model_override=request.model_override
    )
    
    return result
