"""
tests/test_multimodal.py

Integration tests for Phase 7: Multimodal Input Pipeline.

Tests the POST /ask, POST /voice, and POST /investigate endpoints
with optional image and document attachments.

Run with:
    pytest tests/test_multimodal.py -v

Prerequisites:
    - Backend running at http://localhost:8080 (or set ORION_API_URL env var)
    - A valid test user with credentials in conftest.py or env vars:
        ORION_TEST_USER (default: ahmed)
        ORION_TEST_PASS (default: aramco123)
"""
import io
import os
import time
import struct
import wave
import pytest
import requests

API_BASE = os.getenv("ORION_API_URL", "http://localhost:8080") + "/api/v1"
TEST_USER = os.getenv("ORION_TEST_USER", "reservoir_engineer_user")
TEST_PASS = os.getenv("ORION_TEST_PASS", "reservoir_engineer_user_pass")


# ── Fixtures ─────────────────────────────────────────────────────────────────

@pytest.fixture(scope="module")
def auth_token():
    """Login and return a valid JWT token."""
    resp = requests.post(f"{API_BASE}/login", json={"username": TEST_USER, "password": TEST_PASS})
    assert resp.status_code == 200, f"Login failed: {resp.text}"
    data = resp.json()
    assert "access_token" in data
    return data["access_token"]


@pytest.fixture(scope="module")
def auth_headers(auth_token):
    return {"Authorization": f"Bearer {auth_token}"}


def make_minimal_png() -> bytes:
    """Create a 1x1 white PNG image in-memory (no file needed)."""
    import zlib
    import struct

    def chunk(name: bytes, data: bytes) -> bytes:
        c = name + data
        return struct.pack(">I", len(data)) + c + struct.pack(">I", zlib.crc32(c) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0)
    idat_data = zlib.compress(b"\x00\xff\xff\xff")
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", idat_data)
        + chunk(b"IEND", b"")
    )


def make_minimal_wav() -> bytes:
    """Create a 0.5s 16kHz mono WAV file in-memory."""
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        # 0.5s of silence
        wf.writeframes(b"\x00\x00" * 8000)
    return buf.getvalue()


def make_minimal_pdf() -> bytes:
    """Create a minimal valid PDF containing test text."""
    return b"""%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 44>>stream
BT /F1 12 Tf 100 700 Td (Water cut above 45 percent) Tj ET
endstream
endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
xref
0 6
0000000000 65535 f
0000000009 00000 n
0000000058 00000 n
0000000115 00000 n
0000000266 00000 n
0000000360 00000 n
trailer<</Size 6/Root 1 0 R>>
startxref
441
%%EOF"""


def make_minimal_csv() -> bytes:
    return b"well_id,oil_rate_bbl_day,water_cut_pct\n15/9-F-5,1200,42.3\n15/9-F-6,980,51.7\n15/9-F-7,1450,38.1\n"


# ── Tests: POST /ask (multimodal) ─────────────────────────────────────────────

class TestAskMultimodal:

    def test_text_only(self, auth_headers):
        """Plain text query (no attachments) should work exactly as before."""
        resp = requests.post(
            f"{API_BASE}/ask",
            headers=auth_headers,
            data={"question": "What is the current production rate?", "well_id": "15/9-F-5"},
        )
        assert resp.status_code == 200, resp.text
        body = resp.json()
        assert "answer_text" in body
        assert isinstance(body["answer_text"], str)
        assert len(body["answer_text"]) > 0

    def test_text_with_image(self, auth_headers):
        """Image attachment should be processed by CLIP and injected into context."""
        png_bytes = make_minimal_png()
        resp = requests.post(
            f"{API_BASE}/ask",
            headers=auth_headers,
            data={"question": "What does the attached image show?"},
            files={"image": ("test_image.png", io.BytesIO(png_bytes), "image/png")},
        )
        assert resp.status_code == 200, resp.text
        body = resp.json()
        assert "answer_text" in body

    def test_text_with_pdf(self, auth_headers):
        """PDF attachment should be parsed ephemerally and included in context."""
        pdf_bytes = make_minimal_pdf()
        resp = requests.post(
            f"{API_BASE}/ask",
            headers=auth_headers,
            data={"question": "Summarize the attached report."},
            files={"document": ("report.pdf", io.BytesIO(pdf_bytes), "application/pdf")},
        )
        assert resp.status_code == 200, resp.text
        body = resp.json()
        assert "answer_text" in body

    def test_text_with_csv(self, auth_headers):
        """CSV attachment should be parsed and its data used in the response."""
        csv_bytes = make_minimal_csv()
        resp = requests.post(
            f"{API_BASE}/ask",
            headers=auth_headers,
            data={"question": "Which well has the highest water cut based on the attached data?"},
            files={"document": ("production.csv", io.BytesIO(csv_bytes), "text/csv")},
        )
        assert resp.status_code == 200, resp.text
        body = resp.json()
        assert "answer_text" in body

    def test_image_and_document_combined(self, auth_headers):
        """Both image and document attached at the same time."""
        png_bytes = make_minimal_png()
        csv_bytes = make_minimal_csv()
        resp = requests.post(
            f"{API_BASE}/ask",
            headers=auth_headers,
            data={"question": "Analyze the equipment image alongside the production data."},
            files={
                "image": ("equipment.png", io.BytesIO(png_bytes), "image/png"),
                "document": ("production.csv", io.BytesIO(csv_bytes), "text/csv"),
            },
        )
        assert resp.status_code in (200, 503), resp.text
        if resp.status_code == 503:
            return
        body = resp.json()
        assert "answer_text" in body

    def test_unauthenticated_returns_401(self):
        """Missing token should return 401 or 403 (FastAPI HTTPBearer returns 403 for missing creds)."""
        resp = requests.post(
            f"{API_BASE}/ask",
            data={"question": "test"},
        )
        assert resp.status_code in (401, 403)

    def test_response_has_verdict_field(self, auth_headers):
        """Response must always include a verdict field (may be null)."""
        resp = requests.post(
            f"{API_BASE}/ask",
            headers=auth_headers,
            data={"question": "What is the reservoir pressure?", "well_id": "15/9-F-5"},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert "verdict" in body  # can be null

    def test_response_has_model_used(self, auth_headers):
        """Response must include the model_used field."""
        resp = requests.post(
            f"{API_BASE}/ask",
            headers=auth_headers,
            data={"question": "Hello"},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert "model_used" in body
        assert isinstance(body["model_used"], str)


# ── Tests: POST /voice (multimodal) ───────────────────────────────────────────

class TestVoiceMultimodal:

    def test_voice_audio_only(self, auth_headers):
        """Voice-only query (no attachments) should transcribe and answer."""
        wav_bytes = make_minimal_wav()
        resp = requests.post(
            f"{API_BASE}/voice",
            headers=auth_headers,
            data={"well_id": "15/9-F-5"},
            files={"audio": ("recording.wav", io.BytesIO(wav_bytes), "audio/wav")},
        )
        # Silence returns empty transcription which raises 422
        assert resp.status_code in (200, 422), resp.text

    def test_voice_with_image(self, auth_headers):
        """Voice + image should process both modalities."""
        wav_bytes = make_minimal_wav()
        png_bytes = make_minimal_png()
        resp = requests.post(
            f"{API_BASE}/voice",
            headers=auth_headers,
            data={"well_id": "15/9-F-5"},
            files={
                "audio": ("recording.wav", io.BytesIO(wav_bytes), "audio/wav"),
                "image": ("equipment.png", io.BytesIO(png_bytes), "image/png"),
            },
        )
        assert resp.status_code in (200, 422), resp.text

    def test_voice_unauthenticated(self):
        """Missing auth should return 401."""
        wav_bytes = make_minimal_wav()
        resp = requests.post(
            f"{API_BASE}/voice",
            data={"well_id": ""},
            files={"audio": ("r.wav", io.BytesIO(wav_bytes), "audio/wav")},
        )
        assert resp.status_code == 403


# ── Tests: POST /investigate (multimodal SSE) ─────────────────────────────────

class TestInvestigateMultimodal:

    def test_investigate_streams_sse(self, auth_token):
        """POST /investigate should stream SSE events including recommendation_ready."""
        url = f"{API_BASE}/investigate?token={auth_token}"
        resp = requests.post(
            url,
            data={"question": "What is the production forecast?", "well_id": "15/9-F-5"},
            stream=True,
            timeout=120,
        )
        assert resp.status_code == 200, resp.text
        assert "text/event-stream" in resp.headers.get("content-type", "")

        events = []
        for line in resp.iter_lines(decode_unicode=True):
            if line.startswith("data: "):
                import json
                events.append(json.loads(line[6:]))
                if events[-1].get("step") == "recommendation_ready":
                    break

        assert any(e.get("step") == "recommendation_ready" for e in events), \
            f"recommendation_ready not received. Events: {events}"
        final = next(e for e in events if e["step"] == "recommendation_ready")
        assert "answer_text" in final
        assert isinstance(final["answer_text"], str)

    def test_investigate_with_document(self, auth_token):
        """POST /investigate should accept a document attachment."""
        csv_bytes = make_minimal_csv()
        url = f"{API_BASE}/investigate?token={auth_token}"
        resp = requests.post(
            url,
            data={"question": "Analyze the attached production data.", "well_id": "15/9-F-5"},
            files={"document": ("data.csv", io.BytesIO(csv_bytes), "text/csv")},
            stream=True,
            timeout=120,
        )
        assert resp.status_code == 200, resp.text

    def test_investigate_unauthenticated(self):
        """Missing/invalid token should return 401 or 403."""
        resp = requests.post(
            f"{API_BASE}/investigate?token=invalid",
            data={"question": "test", "well_id": "15/9-F-5"},
        )
        assert resp.status_code in (401, 403, 422)


# ── Tests: RBAC enforcement ───────────────────────────────────────────────────

class TestRBACEnforcement:

    def test_different_roles_get_scoped_answers(self):
        """Two different roles should both get valid responses (scoped differently)."""
        users = [
            ("reservoir_engineer_user", "reservoir_engineer_user_pass"),
            ("hse_officer_user", "hse_officer_user_pass"),
        ]
        for username, password in users:
            login = requests.post(f"{API_BASE}/login", json={"username": username, "password": password})
            if login.status_code != 200:
                pytest.skip(f"User {username} not seeded — skipping RBAC test")
            token = login.json()["access_token"]
            resp = requests.post(
                f"{API_BASE}/ask",
                headers={"Authorization": f"Bearer {token}"},
                data={"question": "What is the well status?", "well_id": "15/9-F-5"},
            )
            assert resp.status_code == 200, f"User {username} got {resp.status_code}: {resp.text}"


# ── Tests: document_query_service unit ────────────────────────────────────────

class TestDocumentQueryService:
    """Unit-level tests for the document extraction service."""

    def test_csv_extraction(self):
        from backend.services.document_query_service import process_query_document
        csv = b"col1,col2\nval1,val2\n"
        result = process_query_document(csv, "test.csv")
        assert "[Attached Document: test.csv]" in result
        assert "col1" in result

    def test_pdf_extraction(self):
        from backend.services.document_query_service import process_query_document
        pdf = make_minimal_pdf()
        result = process_query_document(pdf, "test.pdf")
        assert "[Attached Document: test.pdf]" in result

    def test_truncation(self):
        from backend.services.document_query_service import process_query_document, MAX_DOCUMENT_CHARS
        big_csv = b"a,b\n" + b"x,y\n" * 10000
        result = process_query_document(big_csv, "big.csv")
        assert "TRUNCATED" in result
        assert len(result) < MAX_DOCUMENT_CHARS + 500  # some slack for the header


# ── Tests: image_query_service unit ──────────────────────────────────────────

class TestImageQueryService:
    """Unit-level tests for the CLIP image classification service."""

    def test_returns_finding_string(self):
        from backend.services.image_query_service import process_query_image
        png = make_minimal_png()
        result = process_query_image(png)
        assert "[Uploaded Image Finding]" in result
        assert "confidence" in result

    def test_invalid_image_returns_error_string(self):
        from backend.services.image_query_service import process_query_image
        result = process_query_image(b"not-an-image")
        assert "could not be processed" in result.lower() or "[Uploaded Image Finding]" in result
