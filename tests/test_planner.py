import pytest
from unittest.mock import patch
from backend.planner.planner_service import handle_query

@patch("backend.planner.planner_service.retrieve_scoped_context", return_value="Mock context")
@patch("backend.planner.planner_service.generate_answer", return_value=("Mock answer", None, "llama3:8b-instruct"))
def test_handle_query(mock_generate, mock_retrieve):
    result = handle_query(
        role_name="reservoir_engineer",
        question="What is the pressure?",
        well_id=None,
        is_admin=False
    )
    assert result["answer_text"] == "Mock answer"
    assert result["verdict"] is None
    assert result["model_used"] == "llama3:8b-instruct"
    mock_retrieve.assert_called_once()
    mock_generate.assert_called_once()


@patch("backend.planner.planner_service.retrieve_scoped_context", return_value="Mock context")
@patch("backend.planner.planner_service.generate_answer", return_value=("Mock answer with fake well", {"claim_type": "production_rate", "value": 100, "unit": "bbl/d", "well_id": "Fake-Field-1"}, "llama3:8b-instruct"))
def test_fabricated_well_id(mock_generate, mock_retrieve, db_session):
    result = handle_query(
        role_name="reservoir_engineer",
        question="What is the production?",
        well_id="15/9-F-4",
        is_admin=False
    )
    assert result["verdict"] is not None
    assert result["verdict"]["status"] == "flagged"
    assert "could not be confirmed" in result["verdict"]["explanation"]
    assert "Fake-Field-1" in result["verdict"]["explanation"]
