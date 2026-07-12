"""
tests/test_seed.py
Verify that migrate_seed.py correctly populated roles and agent_configs.
"""
import pytest
from sqlalchemy.orm import Session
from backend.db.models import Role, AgentConfig

EXPECTED_ROLES = {
    "exploration_geologist",
    "reservoir_engineer",
    "drilling_engineer",
    "production_engineer",
    "maintenance_engineer",
    "hse_officer",
    "asset_manager",
}

EXPECTED_CONFIG_KEYS = {
    "exploration_geologist",
    "reservoir_engineer",
    "drilling_engineer",
    "production_engineer",
    "maintenance_engineer",
    "hse_officer",
    "asset_manager",
}


def test_seven_roles_seeded(db_session: Session):
    """All 7 roles from TDD §4.3 must be present in the roles table."""
    roles = db_session.query(Role).all()
    role_names = {r.role_name for r in roles}
    missing = EXPECTED_ROLES - role_names
    assert not missing, f"Missing roles: {missing}"


def test_seven_agent_configs_seeded(db_session: Session):
    """All 7 agent_configs from TDD §4.3 must be present."""
    configs = db_session.query(AgentConfig).all()
    config_keys = {c.config_key for c in configs}
    missing = EXPECTED_CONFIG_KEYS - config_keys
    assert not missing, f"Missing agent configs: {missing}"


@pytest.mark.parametrize("role_name", list(EXPECTED_ROLES))
def test_role_has_agent_config_key(db_session: Session, role_name: str):
    """Each role must have a non-null agent_config_key."""
    role = db_session.query(Role).filter_by(role_name=role_name).first()
    assert role is not None, f"Role {role_name!r} not found"
    assert role.agent_config_key, f"Role {role_name!r} has empty agent_config_key"


@pytest.mark.parametrize("config_key", list(EXPECTED_CONFIG_KEYS))
def test_agent_config_fields(db_session: Session, config_key: str):
    """Each agent_config must have non-empty accessible_data and available_tools."""
    config = db_session.query(AgentConfig).filter_by(config_key=config_key).first()
    assert config is not None, f"AgentConfig {config_key!r} not found"
    assert config.accessible_data, f"{config_key}: accessible_data is empty"
    assert config.available_tools, f"{config_key}: available_tools is empty"
    assert config.temperature == 0.0, f"{config_key}: temperature should be 0.0, got {config.temperature}"
    assert config.agent_name, f"{config_key}: agent_name is empty"


def test_idempotency_no_duplicate_roles(db_session: Session):
    """
    Running migrate_seed twice must not duplicate roles.
    We verify by checking that exactly one row per expected role_name exists.
    """
    for role_name in EXPECTED_ROLES:
        count = db_session.query(Role).filter_by(role_name=role_name).count()
        assert count == 1, (
            f"Duplicate role detected: role_name={role_name!r} appears {count} times"
        )


def test_asset_manager_role_is_not_admin_by_default(db_session: Session):
    """
    The base asset_manager role (not the admin variant) should have is_admin=False.
    Admin access is tracked through the _admin role variants.
    """
    role = db_session.query(Role).filter_by(role_name="asset_manager").first()
    assert role is not None
    assert role.is_admin is False, "Base asset_manager should not be admin"


def test_admin_variant_roles_have_is_admin_true(db_session: Session):
    """Admin variant roles (e.g. orion_admin, reservoir_engineer_admin) must have is_admin=True."""
    orion_admin = db_session.query(Role).filter_by(role_name="orion_admin").first()
    assert orion_admin is not None, "orion_admin role not found"
    assert orion_admin.is_admin is True, "orion_admin must have is_admin=True"
