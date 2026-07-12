"""
backend/auth/rbac.py
Agent config loading from YAML, exactly per TDD §4.2.
"""
from pathlib import Path
import yaml

CONFIG_DIR = Path(__file__).parent.parent / "agent_configs"

# Mapping from role_name to YAML filename stem
_ROLE_TO_YAML: dict[str, str] = {
    "exploration_geologist": "exploration_agent",
    "reservoir_engineer":    "reservoir_agent",
    "drilling_engineer":     "drilling_agent",
    "production_engineer":   "production_agent",
    "maintenance_engineer":  "maintenance_agent",
    "hse_officer":           "hse_agent",
    "asset_manager":         "executive_agent",
    # Admin variants use the same YAML as their base role
    "orion_admin":                    "executive_agent",
    "exploration_geologist_admin":    "exploration_agent",
    "reservoir_engineer_admin":       "reservoir_agent",
    "drilling_engineer_admin":        "drilling_agent",
    "production_engineer_admin":      "production_agent",
    "maintenance_engineer_admin":     "maintenance_agent",
    "hse_officer_admin":              "hse_agent",
    "asset_manager_admin":            "executive_agent",
}


def load_agent_config(role_name: str) -> dict:
    """
    Load the agent configuration YAML for a given role_name.

    The function strips the '_admin' suffix if present so that admin users
    share the same agent config as their base department role.

    Args:
        role_name: The role name from the JWT claim.

    Returns:
        Parsed YAML dict representing the agent config.

    Raises:
        FileNotFoundError: If no YAML file is mapped for the role.
        KeyError:          If role_name is unknown.
    """
    yaml_stem = _ROLE_TO_YAML.get(role_name)
    if yaml_stem is None:
        raise KeyError(f"No agent config mapped for role: {role_name!r}")

    yaml_path = CONFIG_DIR / f"{yaml_stem}.yaml"
    if not yaml_path.exists():
        raise FileNotFoundError(
            f"Agent config YAML not found: {yaml_path}. "
            "Ensure backend/agent_configs/ contains all 7 YAML files."
        )

    with open(yaml_path, "r", encoding="utf-8") as f:
        return yaml.safe_load(f)
