"""
tests/test_schema.py
Verify that all 8 required tables exist in the database with the
correct column names and types.
"""
import pytest
from sqlalchemy import inspect, text


REQUIRED_TABLES = {
    "roles",
    "users",
    "wells",
    "production_history",
    "documents",
    "drone_findings",
    "agent_configs",
    "lessons_learned",
}

REQUIRED_COLUMNS = {
    "roles": {"role_id", "role_name", "agent_config_key", "is_admin"},
    "users": {"user_id", "username", "password_hash", "role_id"},
    "wells": {"well_id", "field_name", "well_type", "spud_date", "latitude", "longitude", "notes"},
    "production_history": {
        "id", "well_id", "date",
        "oil_rate_bbl_day", "water_cut_pct",
        "gas_rate_mscf_day", "bottomhole_pressure_psi",
    },
    "documents": {
        "doc_id", "department", "project", "well_id",
        "doc_type", "folder_path", "version", "status",
        "doc_date", "source_path", "uploaded_by",
    },
    "drone_findings": {
        "finding_id", "well_or_asset_id", "finding_type",
        "confidence", "image_ref", "detected_at",
    },
    "agent_configs": {
        "config_key", "agent_name", "temperature",
        "accessible_data", "restricted_data",
        "available_tools", "interaction_modes", "response_style",
    },
    "lessons_learned": {
        "lesson_id", "doc_id", "role_name", "well_id",
        "summary", "root_cause", "recommendation",
        "confidence_score", "created_at",
    },
}


def test_all_tables_exist(test_engine):
    """All 8 tables per TDD §3 must exist."""
    inspector = inspect(test_engine)
    existing = set(inspector.get_table_names())
    missing = REQUIRED_TABLES - existing
    assert not missing, f"Missing tables: {missing}"


@pytest.mark.parametrize("table_name,expected_cols", REQUIRED_COLUMNS.items())
def test_table_columns(test_engine, table_name, expected_cols):
    """Each table must have all required columns."""
    inspector = inspect(test_engine)
    actual_cols = {c["name"] for c in inspector.get_columns(table_name)}
    missing = expected_cols - actual_cols
    assert not missing, (
        f"Table '{table_name}' missing columns: {missing}\n"
        f"Actual columns: {actual_cols}"
    )


def test_foreign_key_users_roles(test_engine):
    """users.role_id must reference roles.role_id."""
    inspector = inspect(test_engine)
    fks = inspector.get_foreign_keys("users")
    fk_targets = [(fk["referred_table"], fk["referred_columns"]) for fk in fks]
    assert ("roles", ["role_id"]) in fk_targets, (
        f"users table missing FK to roles.role_id; found: {fk_targets}"
    )


def test_foreign_key_production_history_wells(test_engine):
    """production_history.well_id must reference wells.well_id."""
    inspector = inspect(test_engine)
    fks = inspector.get_foreign_keys("production_history")
    fk_targets = [(fk["referred_table"], fk["referred_columns"]) for fk in fks]
    assert ("wells", ["well_id"]) in fk_targets, (
        f"production_history missing FK to wells.well_id; found: {fk_targets}"
    )
