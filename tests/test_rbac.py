"""
tests/test_rbac.py
Verify RBAC config loading for all 7 roles.
"""
import pytest
from backend.auth.rbac import load_agent_config

EXPECTED_ROLES = [
    "exploration_geologist",
    "reservoir_engineer",
    "drilling_engineer",
    "production_engineer",
    "maintenance_engineer",
    "hse_officer",
    "asset_manager",
]

EXPECTED_ADMIN_ROLES = [
    "orion_admin",
    "exploration_geologist_admin",
    "reservoir_engineer_admin",
    "drilling_engineer_admin",
    "production_engineer_admin",
    "maintenance_engineer_admin",
    "hse_officer_admin",
    "asset_manager_admin",
]


@pytest.mark.parametrize("role_name", EXPECTED_ROLES)
def test_load_config_all_seven_roles(role_name: str):
    """load_agent_config must return a valid dict for all 7 base roles."""
    config = load_agent_config(role_name)
    assert isinstance(config, dict), f"{role_name}: config is not a dict"
    assert config.get("agent_name"), f"{role_name}: missing agent_name"
    assert config.get("role") == role_name, (
        f"{role_name}: config['role']={config.get('role')!r} != {role_name!r}"
    )
    assert config.get("temperature") == 0.0, (
        f"{role_name}: temperature should be 0.0"
    )


@pytest.mark.parametrize("role_name", EXPECTED_ROLES)
def test_config_has_accessible_data(role_name: str):
    """Each config must have a non-empty accessible_data list."""
    config = load_agent_config(role_name)
    assert "accessible_data" in config, f"{role_name}: missing accessible_data"
    assert len(config["accessible_data"]) > 0, f"{role_name}: accessible_data is empty"


@pytest.mark.parametrize("role_name", EXPECTED_ROLES)
def test_config_has_restricted_data(role_name: str):
    """Each config must have a restricted_data list (non-empty for non-executive roles)."""
    config = load_agent_config(role_name)
    assert "restricted_data" in config, f"{role_name}: missing restricted_data"
    if role_name != "asset_manager":
        assert len(config["restricted_data"]) > 0, (
            f"{role_name}: restricted_data should be non-empty for non-executive agents"
        )


@pytest.mark.parametrize("role_name", EXPECTED_ROLES)
def test_config_has_available_tools(role_name: str):
    """Each config must have at least one available_tool."""
    config = load_agent_config(role_name)
    assert "available_tools" in config, f"{role_name}: missing available_tools"
    assert len(config["available_tools"]) > 0, f"{role_name}: available_tools is empty"


@pytest.mark.parametrize("role_name", EXPECTED_ADMIN_ROLES)
def test_admin_variants_load_valid_config(role_name: str):
    """Admin variant roles must also load a valid config."""
    config = load_agent_config(role_name)
    assert isinstance(config, dict), f"{role_name}: config is not a dict"
    assert config.get("temperature") == 0.0


def test_unknown_role_raises_key_error():
    """An unknown role should raise KeyError, not silently fail."""
    with pytest.raises(KeyError):
        load_agent_config("unknown_hacker_role")


def test_hr_documents_not_in_non_executive_configs():
    """
    hr_documents must be in restricted_data for all non-executive agents.
    RBAC must prevent any non-executive agent from accessing HR data.
    """
    non_executive_roles = [r for r in EXPECTED_ROLES if r != "asset_manager"]
    for role_name in non_executive_roles:
        config = load_agent_config(role_name)
        restricted = config.get("restricted_data", [])
        assert "hr_documents" in restricted, (
            f"{role_name}: hr_documents must be in restricted_data, got: {restricted}"
        )


def test_executive_has_financial_accessible():
    """asset_manager (executive) must be able to access financial_summaries."""
    config = load_agent_config("asset_manager")
    accessible = config.get("accessible_data", [])
    assert "financial_summaries" in accessible, (
        f"asset_manager: financial_summaries must be in accessible_data, got: {accessible}"
    )


def test_non_executive_cannot_access_financial_summaries():
    """financial_summaries must NOT appear in accessible_data for non-executive roles."""
    non_executive_roles = [r for r in EXPECTED_ROLES if r != "asset_manager"]
    for role_name in non_executive_roles:
        config = load_agent_config(role_name)
        accessible = config.get("accessible_data", [])
        assert "financial_summaries" not in accessible, (
            f"{role_name}: financial_summaries must NOT be in accessible_data"
        )
