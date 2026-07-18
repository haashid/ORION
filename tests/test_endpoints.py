import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend.auth.jwt_handler import create_token

client = TestClient(app)

def test_ask_endpoint_no_token():
    response = client.post("/api/v1/ask", data={"question": "Test"})
    assert response.status_code == 403 # Missing credentials

def test_ask_endpoint_with_token():
    token = create_token("res_eng", "reservoir_engineer", False)
    # This will fail at DB or Planner level if not mocked, but we can check if it passes auth
    # To prevent DB error, we can mock the handle_query
    with pytest.MonkeyPatch.context() as m:
        import backend.routers.ask
        m.setattr(backend.routers.ask, "handle_query", lambda **kwargs: {"answer_text": "Mock"})
        
        response = client.post(
            "/api/v1/ask",
            data={"question": "Test"},
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        assert response.json() == {"answer_text": "Mock"}

def test_ask_fabricated_well_id():
    token = create_token("res_eng", "reservoir_engineer", False)
    with pytest.MonkeyPatch.context() as m:
        # Mock handle_query to return what planner_service returns for a fabricated well
        # Wait, the user wants us to assert that a fabricated well_id produces a flagged verdict 
        # in a NORMAL API RESPONSE (status code 200). Since the endpoint simply calls handle_query, 
        # and handle_query returns a 200 dict natively, let's test it unmocked through the client?
        # Actually, handle_query calls Ollama, so we must mock Ollama, but let handle_query run!
        import backend.planner.planner_service
        m.setattr(
            backend.planner.planner_service, 
            "generate_answer", 
            lambda **kwargs: (
                "Mock answer", 
                {"claim_type": "production_rate", "value": 100, "unit": "bbl/day", "well_id": "Fake-Well-99"},
                "mocked_model"
            )
        )
        # Mock DB session in planner_service
        import backend.db.session
        class MockPlannerSession:
            def query(self, *args): return self
            def filter_by(self, **kwargs): return self
            def first(self): return None # well_exists = False
            def close(self): pass
        m.setattr(backend.db.session, "get_session", lambda: MockPlannerSession())

        response = client.post(
            "/api/v1/ask",
            data={"question": "Test", "well_id": "Fake-Well-99"},
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["verdict"] is not None
        assert data["verdict"]["status"] == "flagged"
        assert "could not be confirmed" in data["verdict"]["explanation"]

def test_wells_endpoint_with_token():
    token = create_token("res_eng", "reservoir_engineer", False)
    with pytest.MonkeyPatch.context() as m:
        # Mock DB call
        import backend.routers.wells
        m.setattr(backend.routers.wells, "get_session", lambda: MockSession())
        
        response = client.get(
            "/api/v1/wells",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200

class MockSession:
    def query(self, *args):
        return self
    def filter(self, *args):
        return self
    def order_by(self, *args):
        return self
    def all(self):
        return []
    def close(self):
        pass

def test_vault_search_endpoint_with_token():
    token = create_token("res_eng", "reservoir_engineer", False)
    with pytest.MonkeyPatch.context() as m:
        import backend.routers.vault
        m.setattr(backend.routers.vault, "retrieve_scoped_context", lambda q, a, **kwargs: [{"text": "Mock doc", "metadata": {}}])
        
        response = client.get(
            "/api/v1/vault/search?query=test",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        assert "results" in response.json()

def test_vault_upload_endpoint_with_token():
    token = create_token("res_eng", "reservoir_engineer", False)
    with pytest.MonkeyPatch.context() as m:
        import backend.routers.vault
        m.setattr(backend.routers.vault, "suggest_filing", lambda fn, sn: {"department": "test"})
        
        # Test file upload
        files = {'file': ('test.pdf', b'fake pdf content', 'application/pdf')}
        response = client.post(
            "/api/v1/vault/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        assert "suggested_filing" in response.json()
