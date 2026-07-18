"""
backend/routers/ask.py
POST /ask — multimodal AI query endpoint.
Phase 6: persists each exchange to chat_messages + audit_logs.
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, File, Form, UploadFile, Query
from sqlalchemy.orm import Session

from backend.auth.jwt_handler import get_current_user_role
from backend.planner.planner_service import handle_query
from backend.services.image_query_service import process_query_image
from backend.services.document_query_service import process_query_document
from backend.db.session import SessionLocal
from backend.db.models import ChatMessage, AuditLog

log = logging.getLogger(__name__)
router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/ask")
async def ask_question(
    question: str = Form(...),
    well_id: Optional[str] = Form(None),
    model_override: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None),
    document: Optional[UploadFile] = File(None),
    current_user: dict = Depends(get_current_user_role),
    db: Session = Depends(get_db),
):
    """Multimodal AI query — text + optional image + document."""
    role = current_user.get("role")
    username = current_user.get("sub", "unknown")
    is_admin = current_user.get("is_admin", False)

    if not role:
        raise HTTPException(status_code=401, detail="Invalid token: missing role")

    # ── Multimodal context ────────────────────────────────────────────────────
    extra_context_parts = []
    if image:
        image_bytes = await image.read()
        extra_context_parts.append(process_query_image(image_bytes))
    if document:
        doc_bytes = await document.read()
        extra_context_parts.append(process_query_document(doc_bytes, document.filename))
    extra_context = "\n\n".join(extra_context_parts)

    # ── Reasoning ─────────────────────────────────────────────────────────────
    import asyncio
    try:
        result = await asyncio.wait_for(
            asyncio.to_thread(
                handle_query,
                role_name=role,
                question=question,
                well_id=well_id,
                is_admin=is_admin,
                model_override=model_override,
                extra_context=extra_context,
                username=username,
            ),
            timeout=35.0
        )
    except asyncio.TimeoutError:
        log.error("handle_query timed out after 35 seconds.")
        raise HTTPException(status_code=503, detail="AI service timed out. Please try again.")

    # ── Persist to chat_messages ──────────────────────────────────────────────
    try:
        import json
        verdict_data = result.get("verdict")
        verdict_str = json.dumps(verdict_data) if isinstance(verdict_data, dict) else str(verdict_data) if verdict_data else None

        msg = ChatMessage(
            username=username,
            role_name=role,
            well_id=well_id,
            question=question,
            answer_text=result.get("answer_text"),
            verdict=verdict_str,
            model_used=result.get("model_used"),
        )
        audit = AuditLog(
            username=username,
            action="ASK_QUERY",
            detail=f"well={well_id or '-'} q={question[:80]}",
        )
        db.add(msg)
        db.add(audit)
        db.commit()
    except Exception as exc:
        log.warning("Failed to persist chat message: %s", exc)

    return result


@router.post("/brain/ask")
async def brain_ask_question(
    question: str = Form(...),
    well_id: Optional[str] = Form(None),
    model_override: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None),
    document: Optional[UploadFile] = File(None),
    current_user: dict = Depends(get_current_user_role),
    db: Session = Depends(get_db),
):
    """Omniscient AI query — ignores RBAC."""
    role = current_user.get("role")
    username = current_user.get("sub", "unknown")
    is_admin = current_user.get("is_admin", False)

    if not role:
        raise HTTPException(status_code=401, detail="Invalid token: missing role")

    extra_context_parts = []
    if image:
        image_bytes = await image.read()
        extra_context_parts.append(process_query_image(image_bytes))
    if document:
        doc_bytes = await document.read()
        extra_context_parts.append(process_query_document(doc_bytes, document.filename))
    extra_context = "\n\n".join(extra_context_parts)

    import asyncio
    try:
        result = await asyncio.wait_for(
            asyncio.to_thread(
                handle_query,
                role_name=role,
                question=question,
                well_id=well_id,
                is_admin=is_admin,
                model_override=model_override,
                extra_context=extra_context,
                username=username,
                omniscient=True, # THIS IS THE BYPASS
            ),
            timeout=35.0
        )
    except asyncio.TimeoutError:
        log.error("handle_query timed out after 35 seconds.")
        raise HTTPException(status_code=503, detail="AI service timed out. Please try again.")

    try:
        import json
        verdict_data = result.get("verdict")
        verdict_str = json.dumps(verdict_data) if isinstance(verdict_data, dict) else str(verdict_data) if verdict_data else None

        msg = ChatMessage(
            username=username,
            role_name=role,
            well_id=well_id,
            question=question,
            answer_text=result.get("answer_text"),
            verdict=verdict_str,
            model_used=result.get("model_used"),
        )
        audit = AuditLog(
            username=username,
            action="OMNISCIENT_QUERY",
            detail=f"well={well_id or '-'} q={question[:80]}",
        )
        db.add(msg)
        db.add(audit)
        db.commit()
    except Exception as exc:
        log.warning("Failed to persist chat message: %s", exc)

    return result


@router.get("/chat/history")
def get_chat_history(
    limit: int = Query(50, ge=1, le=200),
    current_user: dict = Depends(get_current_user_role),
    db: Session = Depends(get_db),
):
    """Return the current user's recent chat history (newest first)."""
    username = current_user.get("sub")
    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.username == username)
        .order_by(ChatMessage.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "message_id": m.message_id,
            "question": m.question,
            "answer_text": m.answer_text,
            "verdict": m.verdict,
            "model_used": m.model_used,
            "well_id": m.well_id,
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in messages
    ]
