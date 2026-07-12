"""
backend/routers/investigate.py

GET /api/v1/investigate  — Server-Sent Events stream of the investigation pipeline.
Requires JWT auth. Streams each pipeline step as data: {json}\\n\\n
"""
import json
import logging

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse

from backend.auth.jwt_handler import decode_token
from backend.auth.jwt_handler import get_current_user_role
from backend.services.investigation_service import run_investigation

log = logging.getLogger(__name__)
router = APIRouter()


@router.get("/investigate")
async def investigate(
    question: str = Query(..., description="Engineering question to investigate"),
    well_id: str = Query(..., description="Well ID context for physics validation"),
    current_user: dict = Depends(get_current_user_role),
):
    """
    Streams a step-by-step investigation as Server-Sent Events.
    Each event is: data: {json}\\n\\n
    Final event step="recommendation_ready" carries answer_text + verdict.
    """
    role_name = current_user["role"]
    log.info("Investigation started: role=%s well_id=%s", role_name, well_id)

    async def event_stream():
        try:
            async for event in run_investigation(role_name, question, well_id):
                yield f"data: {json.dumps(event)}\n\n"
        except Exception as e:
            log.error("Investigation stream error: %s", e, exc_info=True)
            yield f"data: {json.dumps({'step': 'error', 'status': 'error', 'detail': str(e)})}\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",       # disable nginx buffering if proxied
        },
    )
