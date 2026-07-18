import json
import logging
from typing import Optional

from fastapi import APIRouter, Depends, Query, Form, File, UploadFile, HTTPException
from fastapi.responses import StreamingResponse

from backend.auth.jwt_handler import decode_token, get_current_user_role
from backend.services.image_query_service import process_query_image
from backend.services.document_query_service import process_query_document
from backend.services.swarm_service import run_swarm_debate

log = logging.getLogger(__name__)
router = APIRouter()

@router.post("/swarm")
async def swarm_debate(
    scenario: str = Form(...),
    token: str = Query(None, description="JWT for SSE auth"),
    image: Optional[UploadFile] = File(None),
    document: Optional[UploadFile] = File(None),
):
    """Streams a 4-agent debate on a specific scenario as SSE."""
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        current_user = decode_token(token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

    log.info("Swarm Debate started for scenario: %s", scenario[:50])

    # Multimodal context
    extra_context_parts = []
    if image:
        extra_context_parts.append(process_query_image(await image.read()))
    if document:
        extra_context_parts.append(process_query_document(await document.read(), document.filename))
    extra_context = "\n\n".join(extra_context_parts)

    async def event_stream():
        try:
            async for event in run_swarm_debate(scenario, extra_context=extra_context):
                yield f"data: {json.dumps(event)}\n\n"
        except Exception as e:
            log.error("Swarm stream error: %s", e, exc_info=True)
            yield f"data: {json.dumps({'step': 'error', 'status': 'error', 'detail': str(e)})}\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
