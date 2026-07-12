"""
backend/routers/voice.py

POST /api/v1/voice — Voice Copilot endpoint.

Pipeline:
  Audio upload → STT (faster-whisper, CPU) → language detection →
  DEMO_MODE cold-swap check → handle_query() [same as /ask] →
  TTS (piper, CPU) → returns JSON + audio FileResponse

Cold-swap handling (ORION_DEMO_MODE):
  - DEMO_MODE=0 (default): if incoming language differs from currently loaded
    Ollama model, return an immediate language_swap_pending response with a
    clear user-facing message. Never silently hang.
  - DEMO_MODE=1: both models are pre-loaded (OLLAMA_MAX_LOADED_MODELS=2 set
    in docker-compose), so no swap occurs. Proceed without warning.
"""
import logging
import os
import tempfile
import uuid

from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from fastapi.responses import FileResponse

from backend.auth.jwt_handler import get_current_user_role
from backend.services.stt_service import transcribe
from backend.services.tts_service import synthesize
from backend.services.language_detect import detect_language
from backend.planner.planner_service import handle_query

log = logging.getLogger(__name__)
router = APIRouter()

DEMO_MODE = os.environ.get("ORION_DEMO_MODE", "0").strip() == "1"

# Track the last model language loaded (best-effort; resets on restart)
# Used only in non-demo mode to detect swap conditions.
_last_language_loaded: str = "en"


@router.post("/voice")
async def voice_query(
    audio: UploadFile = File(..., description="WAV/MP3/OGG audio clip"),
    well_id: str = Form("", description="Well ID context for physics validation"),
    current_user: dict = Depends(get_current_user_role),
):
    """
    Push-to-talk Voice Copilot.
    - Transcribes audio with faster-whisper (CPU)
    - Detects language
    - In non-demo mode: warns user if a model cold-swap would occur (~59s)
    - Calls handle_query() — identical reasoning pipeline as /ask
    - Synthesizes spoken response with Piper TTS (CPU)
    - Returns JSON + audio file path
    """
    global _last_language_loaded
    role_name = current_user["role"]
    is_admin = current_user.get("is_admin", False)

    # ── Save uploaded audio to a temp file ───────────────────────────────────
    suffix = os.path.splitext(audio.filename or "clip.wav")[1] or ".wav"
    tmp_audio = os.path.join(tempfile.gettempdir(), f"orion_voice_{uuid.uuid4().hex}{suffix}")
    with open(tmp_audio, "wb") as f:
        f.write(await audio.read())

    # ── STT: transcribe ───────────────────────────────────────────────────────
    try:
        question = transcribe(tmp_audio)
    except Exception as e:
        log.error("STT failed: %s", e)
        raise HTTPException(status_code=500, detail=f"Transcription failed: {e}")

    if not question:
        raise HTTPException(status_code=422, detail="Transcription returned empty text")

    # ── Language detection ────────────────────────────────────────────────────
    lang = detect_language(question)

    # ── Cold-swap check (non-demo mode only) ─────────────────────────────────
    if not DEMO_MODE and lang != _last_language_loaded:
        log.info(
            "Language swap detected (%s → %s) in non-demo mode. Returning swap warning.",
            _last_language_loaded, lang,
        )
        return {
            "language_swap_pending": True,
            "detected_language": lang,
            "transcribed_question": question,
            "message": (
                f"Switching language model ({_last_language_loaded.upper()} → {lang.upper()}). "
                "This may take up to 60 seconds on this hardware. "
                "Please resubmit your question in approximately 1 minute."
            ),
            "model_used": None,
            "answer_text": None,
            "verdict": None,
        }

    # Update tracked language (optimistic — actual Ollama model may still be loading)
    _last_language_loaded = lang

    # ── Reasoning: identical to /ask ─────────────────────────────────────────
    try:
        result = handle_query(
            role_name=role_name,
            question=question,
            well_id=well_id or None,
            is_admin=is_admin,
        )
    except Exception as e:
        log.error("handle_query failed in /voice: %s", e)
        raise HTTPException(status_code=500, detail=f"Reasoning failed: {e}")

    # ── TTS: synthesize spoken response ──────────────────────────────────────
    audio_out = os.path.join(tempfile.gettempdir(), f"orion_tts_{uuid.uuid4().hex}.wav")
    tts_ok = False
    try:
        synthesize(result["answer_text"], lang, audio_out)
        tts_ok = True
        audio_size = os.path.getsize(audio_out)
    except Exception as e:
        log.warning("TTS synthesis failed: %s", e)
        audio_size = 0

    response_body = {
        "language_swap_pending": False,
        "detected_language": lang,
        "transcribed_question": question,
        "answer_text": result["answer_text"],
        "verdict": result["verdict"],
        "model_used": result["model_used"],
        "audio_response_path": audio_out if tts_ok else None,
        "audio_size_bytes": audio_size,
    }

    # Return JSON. The frontend fetches the audio path separately via GET /voice/audio
    return response_body


@router.get("/voice/audio")
async def get_audio(path: str):
    """
    Serve a synthesized audio file by path (returned from POST /voice).
    In production this would be served from object storage; for demo it's a temp file.
    """
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Audio file not found")
    return FileResponse(path, media_type="audio/wav", filename="orion_response.wav")
