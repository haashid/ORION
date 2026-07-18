import os
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

# No POSTGRES_HOST override needed when running inside container

from backend.main import app
from backend.auth.jwt_handler import create_token

client = TestClient(app)

# Helper to create tokens
def get_token(role: str, is_admin: bool):
    return create_token(username="testuser", role_name=role, is_admin=is_admin)

@pytest.fixture
def mock_ollama(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "")
    with patch('backend.services.llm_service.requests.post') as mock_post:
        mock_resp = MagicMock()
        mock_resp.json.return_value = {"message": {"content": "Mocked response."}}
        mock_post.return_value = mock_resp
        yield mock_post

def test_bilingual_routing_english(mock_ollama):
    token = get_token("reservoir_engineer", False)
    response = client.post("/api/v1/ask", 
                           headers={"Authorization": f"Bearer {token}"},
                           data={"question": "What is the decline rate?"})
    
    assert response.status_code == 200
    assert response.json()["model_used"] == "qwen2.5-coder:7b"

def test_bilingual_routing_arabic(mock_ollama):
    token = get_token("reservoir_engineer", False)
    response = client.post("/api/v1/ask", 
                           headers={"Authorization": f"Bearer {token}"},
                           data={"question": "ما هو معدل التراجع؟"})
    
    assert response.status_code == 200
    assert response.json()["model_used"] == "aya:8b"

def test_admin_model_override(mock_ollama):
    token = get_token("reservoir_engineer", True)
    response = client.post("/api/v1/ask", 
                           headers={"Authorization": f"Bearer {token}"},
                           data={"question": "What is the decline rate?", "model_override": "gpt-4"})
    
    assert response.status_code == 200
    assert response.json()["model_used"] == "gpt-4"

def test_non_admin_model_override_ignored(mock_ollama):
    token = get_token("reservoir_engineer", False)
    response = client.post("/api/v1/ask", 
                           headers={"Authorization": f"Bearer {token}"},
                           data={"question": "What is the decline rate?", "model_override": "gpt-4"})
    
    assert response.status_code == 200
    # Should ignore gpt-4 and fallback to default English model
    assert response.json()["model_used"] == "qwen2.5-coder:7b"

import time

@pytest.mark.integration
def test_live_ollama_routing_arabic():
    """Run this test manually with `--run-integration` when ALLaM is available."""
    if os.getenv("RUN_INTEGRATION") != "1":
        pytest.skip("Integration tests skipped unless RUN_INTEGRATION=1")
        
    token = get_token("reservoir_engineer", False)
    
    start_time = time.time()
    response = client.post("/api/v1/ask", 
                           headers={"Authorization": f"Bearer {token}"},
                           data={"question": "ما هو إنتاج النفط في حقل فولفي؟", "well_id": "15/9-F-4"})
    latency = time.time() - start_time
    print(f"\n[Aya-8B] Live latency: {latency:.2f} seconds")
    
    assert response.status_code == 200
    data = response.json()
    assert data["model_used"] == "aya:8b"
    
    answer = data["answer_text"]
    assert len(answer) > 10, "Response is too short or empty"
    assert "error" not in answer.lower(), "Response contains an error message"
    
    has_arabic = any("\u0600" <= c <= "\u06FF" for c in answer)
    assert has_arabic, f"Response didn't contain Arabic text: {answer}"
    print(f"[Aya-8B] Output: {answer}")

@pytest.mark.integration
def test_live_ollama_routing_english():
    """Run this test manually with `--run-integration` when Llama3 is available."""
    if os.getenv("RUN_INTEGRATION") != "1":
        pytest.skip("Integration tests skipped unless RUN_INTEGRATION=1")
        
    token = get_token("reservoir_engineer", False)
    
    start_time = time.time()
    response = client.post("/api/v1/ask", 
                           headers={"Authorization": f"Bearer {token}"},
                           data={"question": "What is the oil production rate?", "well_id": "15/9-F-4"})
    latency = time.time() - start_time
    print(f"\n[Llama3:8B-Instruct] Live latency: {latency:.2f} seconds")
    
    assert response.status_code == 200
    data = response.json()
    assert data["model_used"] == "llama3:8b-instruct"
    
    answer = data["answer_text"]
    assert len(answer) > 10, "Response is too short or empty"
    assert "error" not in answer.lower(), "Response contains an error message"
    print(f"[Llama3:8B-Instruct] Output: {answer}")
