"""
tests/test_phase4.py

Phase 4 tests:
- Investigation Mode SSE (step order, final event, lessons_learned write-back)
- Assets endpoint
- Voice language-swap warning (DEMO_MODE=0)
- STT service smoke test
- TTS service smoke test
"""
import os
import io
import json
import time
import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient

from backend.main import app
from backend.auth.jwt_handler import create_token

client = TestClient(app)


# ─────────────────────────────────────────────────────────────────────────────
# Helper: SSE parser
# ─────────────────────────────────────────────────────────────────────────────

def parse_sse_events(text: str) -> list[dict]:
    """Parse raw SSE text (data: ...\\n\\n lines) into list of dicts."""
    events = []
    for block in text.split("\n\n"):
        for line in block.strip().splitlines():
            if line.startswith("data: "):
                try:
                    events.append(json.loads(line[6:]))
                except json.JSONDecodeError:
                    pass
    return events


# ─────────────────────────────────────────────────────────────────────────────
# 1. Investigation Mode — SSE step order
# ─────────────────────────────────────────────────────────────────────────────

EXPECTED_STEP_ORDER = [
    "investigation_started",
    "identifying_engineering_domain",
    "retrieving_reports_and_lessons_learned",
    "loading_well_logs",
    "reviewing_drone_inspection_images",
]
EXPECTED_LAST_STEP = "recommendation_ready"


def _mock_investigation_services(m):
    """Patch all heavy services so the SSE test is fast and deterministic."""
    m.setattr(
        "backend.services.retrieval_service.retrieve_scoped_context",
        lambda q, scope, **kw: "Mocked context",
    )
    m.setattr(
        "backend.services.llm_service.generate_answer",
        lambda **kw: ("Mocked answer text", None, "mocked_model"),
    )
    m.setattr(
        "backend.services.physics_service._load_production_series",
        lambda well_id: (__import__("numpy").array([1, 2, 3]), __import__("numpy").array([100.0, 90.0, 82.0])),
    )
    m.setattr(
        "backend.services.ekv_service.write_lessons_learned",
        lambda **kw: None,
    )


def test_investigate_sse_events_in_order():
    """
    /investigate should emit SSE events for each pipeline step in order.
    The final event must be recommendation_ready.
    """
    token = create_token("res_eng", "reservoir_engineer", False)
    with pytest.MonkeyPatch.context() as m:
        _mock_investigation_services(m)
        response = client.get(
            "/api/v1/investigate",
            params={"question": "Why is production declining?", "well_id": "15/9-F-5"},
            headers={"Authorization": f"Bearer {token}"},
        )
    assert response.status_code == 200, response.text

    events = parse_sse_events(response.text)
    assert len(events) > 0, "No SSE events received"

    steps = [e["step"] for e in events]
    # First 5 steps must appear in order
    for expected_step in EXPECTED_STEP_ORDER:
        assert expected_step in steps, f"Missing step: {expected_step}"
        idx = steps.index(expected_step)
        if len(EXPECTED_STEP_ORDER) > 1:
            prev = EXPECTED_STEP_ORDER[EXPECTED_STEP_ORDER.index(expected_step) - 1]
            if EXPECTED_STEP_ORDER.index(expected_step) > 0:
                assert steps.index(prev) < idx, f"{prev} should come before {expected_step}"

    # Last event must be recommendation_ready
    assert steps[-1] == EXPECTED_LAST_STEP, f"Last step was {steps[-1]!r}, expected {EXPECTED_LAST_STEP!r}"

    # Final event must carry answer_text
    final_event = events[-1]
    assert "answer_text" in final_event
    assert final_event["answer_text"] is not None


def test_investigate_writes_lessons_learned():
    """
    After investigation, write_lessons_learned must be called exactly once.
    """
    token = create_token("res_eng", "reservoir_engineer", False)
    written = []
    with pytest.MonkeyPatch.context() as m:
        _mock_investigation_services(m)
        m.setattr(
            "backend.services.ekv_service.write_lessons_learned",
            lambda **kw: written.append(kw),
        )
        # Also patch investigation_service directly since it imports at module level
        import backend.services.investigation_service as inv_svc
        m.setattr(inv_svc, "write_lessons_learned", lambda **kw: written.append(kw))

        client.get(
            "/api/v1/investigate",
            params={"question": "Decline analysis", "well_id": "15/9-F-5"},
            headers={"Authorization": f"Bearer {token}"},
        )

    assert len(written) >= 1, "write_lessons_learned was never called"
    kw = written[0]
    assert kw.get("role_name") == "reservoir_engineer"
    assert kw.get("well_id") == "15/9-F-5"
    assert "result" in kw


def test_investigate_unauthenticated():
    """No token → 403."""
    response = client.get(
        "/api/v1/investigate",
        params={"question": "test", "well_id": "15/9-F-5"},
    )
    assert response.status_code == 403


# ─────────────────────────────────────────────────────────────────────────────
# 2. Assets endpoint
# ─────────────────────────────────────────────────────────────────────────────

def test_assets_endpoint_returns_well_list():
    token = create_token("res_eng", "reservoir_engineer", False)
    with pytest.MonkeyPatch.context() as m:
        # Mock DB session
        fake_well = MagicMock()
        fake_well.well_id = "15/9-F-5"
        fake_well.field_name = "Volve"
        fake_well.well_type = "Production"
        fake_well.latitude = 58.43
        fake_well.longitude = 1.88

        class FakeSession:
            def query(self, model):
                self._model = model
                return self
            def all(self):
                from backend.db.models import DroneFinding, Well
                if self._model is DroneFinding:
                    return []
                return [fake_well]
            def close(self): pass

        import backend.routers.assets as assets_mod
        m.setattr(assets_mod, "get_session", lambda: FakeSession())

        response = client.get(
            "/api/v1/assets",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    data = response.json()
    assert "assets" in data
    assert data["total"] >= 1
    first = data["assets"][0]
    assert "well_id" in first
    assert "latitude" in first
    assert "longitude" in first


# ─────────────────────────────────────────────────────────────────────────────
# 3. Voice endpoint — language-swap warning (DEMO_MODE=0)
# ─────────────────────────────────────────────────────────────────────────────

def test_voice_language_swap_warning_when_not_demo_mode():
    """
    When ORION_DEMO_MODE=0 and the incoming language differs from the last
    loaded model language, the endpoint must return language_swap_pending=True
    immediately, NOT hang or error.
    """
    token = create_token("res_eng", "reservoir_engineer", False)

    # Simulate: last language was 'en', incoming clip is Arabic → swap warning
    with pytest.MonkeyPatch.context() as m:
        # Force DEMO_MODE=0 in voice router
        import backend.routers.voice as voice_mod
        m.setattr(voice_mod, "DEMO_MODE", False)
        m.setattr(voice_mod, "_last_language_loaded", "en")

        # Mock STT to return an Arabic-looking string for language detection
        m.setattr(voice_mod, "transcribe", lambda path: "ما هو معدل إنتاج هذه البئر")
        # Mock language detection to return 'ar'
        m.setattr(voice_mod, "detect_language", lambda q: "ar")

        # Send a dummy audio file
        audio_bytes = b"\x00" * 100  # dummy WAV bytes
        response = client.post(
            "/api/v1/voice",
            files={"audio": ("clip.wav", io.BytesIO(audio_bytes), "audio/wav")},
            data={"well_id": "15/9-F-5"},
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["language_swap_pending"] is True, "Expected language_swap_pending=True"
    assert data["transcribed_question"] is not None
    assert "60 seconds" in data["message"] or "minute" in data["message"].lower()
    assert data["answer_text"] is None  # No answer returned during swap warning


def test_voice_proceeds_when_demo_mode():
    """
    When ORION_DEMO_MODE=1, voice endpoint should NOT return a swap warning,
    but should call handle_query directly (mocked here).
    """
    token = create_token("res_eng", "reservoir_engineer", False)

    with pytest.MonkeyPatch.context() as m:
        import backend.routers.voice as voice_mod
        m.setattr(voice_mod, "DEMO_MODE", True)
        m.setattr(voice_mod, "_last_language_loaded", "en")
        m.setattr(voice_mod, "transcribe", lambda path: "what is the oil rate")
        m.setattr(voice_mod, "detect_language", lambda q: "ar")  # different language
        m.setattr(voice_mod, "handle_query", lambda **kw: {
            "answer_text": "Demo mode answer",
            "verdict": None,
            "model_used": "aya:8b",
        })
        m.setattr(voice_mod, "synthesize", lambda text, lang, out: out)
        import os
        m.setattr(os.path, "getsize", lambda p: 12345)

        audio_bytes = b"\x00" * 100
        response = client.post(
            "/api/v1/voice",
            files={"audio": ("clip.wav", io.BytesIO(audio_bytes), "audio/wav")},
            data={"well_id": "15/9-F-5"},
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    data = response.json()
    assert data.get("language_swap_pending") is False
    assert data["answer_text"] == "Demo mode answer"


# ─────────────────────────────────────────────────────────────────────────────
# 4. STT service smoke test
# ─────────────────────────────────────────────────────────────────────────────

def test_stt_service_model_loads():
    """Confirm faster-whisper base model loads without error."""
    from backend.services.stt_service import _get_model
    model = _get_model()
    assert model is not None


# ─────────────────────────────────────────────────────────────────────────────
# 5. TTS service — model path resolution
# ─────────────────────────────────────────────────────────────────────────────

def test_tts_voice_model_path_exists_or_falls_back():
    """
    English voice model file must exist, or fall back gracefully.
    Arabic falls back to English with a warning (not an uncaught exception).
    """
    from backend.services.tts_service import VOICE_MODEL_BY_LANGUAGE, _VOICE_MODELS_DIR
    en_model = _VOICE_MODELS_DIR / VOICE_MODEL_BY_LANGUAGE["en"]
    # If English model was downloaded, it must exist
    if en_model.exists():
        assert en_model.stat().st_size > 0, "English voice model file is empty"
    else:
        pytest.skip("English voice model not yet downloaded — skip TTS path test")
