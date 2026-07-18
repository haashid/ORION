"""
backend/routers/investigate.py
POST /api/v1/investigate — SSE investigation stream.
Phase 6: persists completed investigations to DB + audit log.
"""
import json
import logging
from typing import Optional

from fastapi import APIRouter, Depends, Query, Form, File, UploadFile, HTTPException
from fastapi.responses import StreamingResponse

from backend.auth.jwt_handler import decode_token, get_current_user_role
from backend.services.investigation_service import run_investigation
from backend.services.image_query_service import process_query_image
from backend.services.document_query_service import process_query_document
from backend.db.session import SessionLocal
from backend.db.models import Investigation, AuditLog

log = logging.getLogger(__name__)
router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/investigate")
async def investigate(
    question: str = Form(...),
    well_id: str = Form(""),
    token: str = Query(None, description="JWT for SSE auth"),
    image: Optional[UploadFile] = File(None),
    document: Optional[UploadFile] = File(None),
):
    """Streams a step-by-step investigation as SSE. Final event carries verdict + persists to DB."""
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        current_user = decode_token(token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

    role_name = current_user["role"]
    username = current_user.get("sub", "unknown")
    log.info("Investigation started: role=%s well_id=%s", role_name, well_id)

    # Multimodal context
    extra_context_parts = []
    if image:
        extra_context_parts.append(process_query_image(await image.read()))
    if document:
        extra_context_parts.append(process_query_document(await document.read(), document.filename))
    extra_context = "\n\n".join(extra_context_parts)

    # Write audit log (non-blocking, best-effort)
    try:
        db = SessionLocal()
        db.add(AuditLog(
            username=username,
            action="INVESTIGATION_TRIGGER",
            detail=f"well={well_id or '-'} q={question[:80]}",
        ))
        db.commit()
        db.close()
    except Exception as exc:
        log.warning("Failed to write audit log for investigation: %s", exc)

    async def event_stream():
        all_steps = []
        final_event = None
        try:
            async for event in run_investigation(
                role_name, question, well_id or None, extra_context=extra_context, username=username
            ):
                all_steps.append(event)
                if event.get("step") == "recommendation_ready":
                    final_event = event
                yield f"data: {json.dumps(event)}\n\n"
        except Exception as e:
            log.error("Investigation stream error: %s", e, exc_info=True)
            yield f"data: {json.dumps({'step': 'error', 'status': 'error', 'detail': str(e)})}\n\n"
            return

        # Persist completed investigation
        if final_event:
            try:
                db = SessionLocal()
                
                verdict_data = final_event.get("verdict")
                verdict_str = json.dumps(verdict_data) if isinstance(verdict_data, dict) else str(verdict_data) if verdict_data else None

                inv = Investigation(
                    role_name=role_name,
                    username=username,
                    well_id=well_id or None,
                    question=question,
                    answer_text=final_event.get("answer_text"),
                    verdict=verdict_str,
                    confidence_score=final_event.get("confidence_score"),
                    model_used=final_event.get("model_used"),
                    steps_json=all_steps,
                )
                db.add(inv)
                db.commit()
                inv_id = inv.investigation_id
                db.close()
                log.info("Investigation #%d persisted.", inv_id)
                # Send the DB ID back to client
                yield f"data: {json.dumps({'step': 'persisted', 'investigation_id': inv_id})}\n\n"
            except Exception as exc:
                log.warning("Failed to persist investigation: %s", exc)

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.get("/investigations")
def list_investigations(
    limit: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_user_role),
):
    """Return recent investigations for the current user (or all if admin)."""
    username = current_user.get("sub")
    is_admin = current_user.get("is_admin", False)
    db = SessionLocal()
    try:
        q = db.query(Investigation)
        if not is_admin:
            q = q.filter(Investigation.username == username)
        items = q.order_by(Investigation.created_at.desc()).limit(limit).all()
        return [
            {
                "investigation_id": i.investigation_id,
                "role_name": i.role_name,
                "question": i.question,
                "well_id": i.well_id,
                "verdict": i.verdict,
                "confidence_score": i.confidence_score,
                "model_used": i.model_used,
                "created_at": i.created_at.isoformat() if i.created_at else None,
                "answer_preview": (i.answer_text or "")[:200],
            }
            for i in items
        ]
    finally:
        db.close()


@router.get("/investigations/{investigation_id}")
def get_investigation(
    investigation_id: int,
    current_user: dict = Depends(get_current_user_role),
):
    """Get full details of a single investigation."""
    db = SessionLocal()
    try:
        inv = db.query(Investigation).filter(
            Investigation.investigation_id == investigation_id
        ).first()
        if not inv:
            raise HTTPException(status_code=404, detail="Investigation not found")
        if not current_user.get("is_admin") and inv.username != current_user.get("sub"):
            raise HTTPException(status_code=403, detail="Access denied")
        return {
            "investigation_id": inv.investigation_id,
            "role_name": inv.role_name,
            "username": inv.username,
            "well_id": inv.well_id,
            "question": inv.question,
            "answer_text": inv.answer_text,
            "verdict": inv.verdict,
            "confidence_score": inv.confidence_score,
            "model_used": inv.model_used,
            "steps_json": inv.steps_json,
            "created_at": inv.created_at.isoformat() if inv.created_at else None,
        }
    finally:
        db.close()
