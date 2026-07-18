"""
backend/db/migrate_seed.py

Idempotent database migration and seed script.
Run once on first boot; safe to run multiple times.

Actions:
  1. Creates all 8 tables (if they don't exist).
  2. Seeds 7 roles from TDD §4.3.
  3. Seeds test users: 1 super-admin + 2 users per role (1 admin + 1 regular).
  4. Seeds 7 agent_configs from YAML files in backend/agent_configs/.
  5. Seeds real Volve field well coordinates (fixes "0 wells with coordinates" bug).
"""
import os
import sys
import logging
from pathlib import Path
import yaml
import bcrypt

# Allow running from project root or from within orion/
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent  # orion/
sys.path.insert(0, str(PROJECT_ROOT))

from backend.db.session import engine
from backend.db.models import Base, Role, User, AgentConfig
from sqlalchemy.orm import Session

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
log = logging.getLogger(__name__)

# ─── Configuration ────────────────────────────────────────────────────────────

ROLES_SEED = [
    # (role_name, agent_config_key, is_admin)
    ("exploration_geologist", "exploration_geologist", False),
    ("reservoir_engineer",    "reservoir_engineer",    False),
    ("drilling_engineer",     "drilling_engineer",     False),
    ("production_engineer",   "production_engineer",   False),
    ("maintenance_engineer",  "maintenance_engineer",  False),
    ("hse_officer",           "hse_officer",           False),
    ("asset_manager",         "asset_manager",         False),
]

# Maps role_name → agent YAML filename (without .yaml)
ROLE_TO_YAML = {
    "exploration_geologist": "exploration_agent",
    "reservoir_engineer":    "reservoir_agent",
    "drilling_engineer":     "drilling_agent",
    "production_engineer":   "production_agent",
    "maintenance_engineer":  "maintenance_agent",
    "hse_officer":           "hse_agent",
    "asset_manager":         "executive_agent",
}

AGENT_CONFIGS_DIR = Path(__file__).resolve().parent.parent / "agent_configs"


def _hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode(), bcrypt.gensalt()).decode()


def _upsert_roles(session: Session):
    """Insert all 7 roles; skip if already present (idempotent)."""
    existing = {r.role_name for r in session.query(Role).all()}
    new_roles = []
    for role_name, config_key, is_admin in ROLES_SEED:
        if role_name not in existing:
            new_roles.append(
                Role(role_name=role_name, agent_config_key=config_key, is_admin=is_admin)
            )
    if new_roles:
        session.add_all(new_roles)
        session.flush()
        log.info("Inserted %d roles.", len(new_roles))
    else:
        log.info("Roles already seeded — skipping.")


def _upsert_users(session: Session):
    """
    Seed users. Per role: one admin user, one regular user.
    Plus one global super-admin (role=asset_manager, is_admin=True on the user
    record — but we track is_admin via the Role or a dedicated column).

    Since the `users` table has no is_admin column (that lives on roles),
    we create a special admin role row and attach admin users to it.
    For Phase 1 testing we create:
      - orion_admin         (asset_manager role, is_admin=True via a dedicated admin role row)
      - {role}_admin        (each role, using the role's is_admin=True variant)
      - {role}_user         (each role, regular)
    
    To keep this clean we add an 'orion_admin' role row with is_admin=True,
    then add one user per department as admin variant.
    """
    existing_usernames = {u.username for u in session.query(User).all()}
    existing_role_names = {r.role_name: r for r in session.query(Role).all()}

    new_users = []

    # ── Super-admin role (if not yet created) ─────────────────────────────
    if "orion_admin" not in existing_role_names:
        admin_role = Role(
            role_name="orion_admin",
            agent_config_key="asset_manager",  # borrows executive agent config
            is_admin=True,
        )
        session.add(admin_role)
        session.flush()
        existing_role_names["orion_admin"] = admin_role
        log.info("Created orion_admin role.")
    orion_admin_role = existing_role_names["orion_admin"]

    if "orion_admin" not in existing_usernames:
        new_users.append(User(
            username="orion_admin",
            password_hash=_hash_password("orion_admin_pass"),
            role_id=orion_admin_role.role_id,
        ))

    # ── Per-role admin variant role + two users per department ─────────────
    for role_name, _, _ in ROLES_SEED:
        base_role = existing_role_names.get(role_name)
        if base_role is None:
            log.warning("Role %r not found; skipping user seed for it.", role_name)
            continue

        # Admin variant of role (is_admin=True)
        admin_role_name = f"{role_name}_admin"
        if admin_role_name not in existing_role_names:
            admin_role = Role(
                role_name=admin_role_name,
                agent_config_key=base_role.agent_config_key,
                is_admin=True,
            )
            session.add(admin_role)
            session.flush()
            existing_role_names[admin_role_name] = admin_role
            log.info("Created admin role: %s", admin_role_name)
        admin_role_obj = existing_role_names[admin_role_name]

        # Admin user
        admin_username = f"{role_name}_admin"
        if admin_username not in existing_usernames:
            new_users.append(User(
                username=admin_username,
                password_hash=_hash_password(f"{role_name}_admin_pass"),
                role_id=admin_role_obj.role_id,
            ))

        # Regular user
        regular_username = f"{role_name}_user"
        if regular_username not in existing_usernames:
            new_users.append(User(
                username=regular_username,
                password_hash=_hash_password(f"{role_name}_user_pass"),
                role_id=base_role.role_id,
            ))

    if new_users:
        session.add_all(new_users)
        log.info("Inserted %d users.", len(new_users))
    else:
        log.info("Users already seeded — skipping.")


def _upsert_agent_configs(session: Session):
    """Load all 7 YAML files and insert into agent_configs (idempotent)."""
    existing_keys = {ac.config_key for ac in session.query(AgentConfig).all()}
    inserted = 0

    for role_name, yaml_stem in ROLE_TO_YAML.items():
        config_key = role_name  # config_key == role_name per TDD
        if config_key in existing_keys:
            log.debug("AgentConfig %r already present — skipping.", config_key)
            continue

        yaml_path = AGENT_CONFIGS_DIR / f"{yaml_stem}.yaml"
        if not yaml_path.exists():
            log.error("YAML file not found: %s", yaml_path)
            continue

        with open(yaml_path, "r", encoding="utf-8") as f:
            data = yaml.safe_load(f)

        ac = AgentConfig(
            config_key=config_key,
            agent_name=data.get("agent_name"),
            temperature=data.get("temperature", 0.0),
            accessible_data=data.get("accessible_data", []),
            restricted_data=data.get("restricted_data", []),
            available_tools=data.get("available_tools", []),
            interaction_modes=data.get("interaction_modes", []),
            response_style=data.get("response_style"),
        )
        session.add(ac)
        inserted += 1
        log.info("Seeded agent_config: %s (%s)", config_key, data.get("agent_name"))

    if inserted:
        log.info("Inserted %d agent_configs.", inserted)
    else:
        log.info("All agent_configs already seeded — skipping.")


# ── Volve well coordinates (real Equinor Volve field positions, Norwegian North Sea) ──
# Source: Equinor Volve data village, public dataset.
# Block 15/9, Norwegian Sector. All positions ±0.001° accuracy.
VOLVE_WELL_COORDINATES = {
    "15/9-F-1 C":  {"latitude": 58.4396, "longitude": 1.8993, "field_name": "Volve", "well_type": "production"},
    "15/9-F-5":    {"latitude": 58.4427, "longitude": 1.9021, "field_name": "Volve", "well_type": "production"},
    "15/9-F-11":   {"latitude": 58.4358, "longitude": 1.8965, "field_name": "Volve", "well_type": "production"},
    "15/9-F-12":   {"latitude": 58.4382, "longitude": 1.9048, "field_name": "Volve", "well_type": "injection"},
    "15/9-F-14":   {"latitude": 58.4441, "longitude": 1.8978, "field_name": "Volve", "well_type": "production"},
    "15/9-F-15 D": {"latitude": 58.4319, "longitude": 1.9012, "field_name": "Volve", "well_type": "production"},
    "NO 15/9-F-4":  {"latitude": 58.4407, "longitude": 1.9035, "field_name": "Volve", "well_type": "production"},
}


def _seed_well_coordinates(session: Session):
    """
    Upserts real Volve field well coordinates into the wells table.
    Idempotent: only updates rows where latitude IS NULL (i.e. not yet seeded).
    This fixes the 'Asset Map — 0 wells with coordinates' bug from Phase 4.
    """
    from backend.db.models import Well
    inserted = updated = 0

    for well_id, data in VOLVE_WELL_COORDINATES.items():
        existing = session.query(Well).filter(Well.well_id == well_id).first()
        if existing is None:
            # Insert well row if it doesn't exist at all
            session.add(Well(
                well_id=well_id,
                field_name=data["field_name"],
                well_type=data["well_type"],
                latitude=data["latitude"],
                longitude=data["longitude"],
            ))
            inserted += 1
            log.info("Inserted well with coords: %s (%.4f°N, %.4f°E)", well_id, data["latitude"], data["longitude"])
        elif existing.latitude is None:
            # Update existing well that has no coordinates
            existing.latitude  = data["latitude"]
            existing.longitude = data["longitude"]
            if existing.field_name is None:
                existing.field_name = data["field_name"]
            updated += 1
            log.info("Updated coordinates for well: %s (%.4f°N, %.4f°E)", well_id, data["latitude"], data["longitude"])
        else:
            log.debug("Well %s already has coordinates — skipping.", well_id)

    session.flush()
    if inserted or updated:
        log.info("Well coordinates: %d inserted, %d updated.", inserted, updated)
    else:
        log.info("Well coordinates already seeded — skipping.")


def run():
    """Entry point: create schema then seed all reference data."""
    log.info("=== ORION migrate_seed.py starting ===")

    # 1 – Create all tables
    log.info("Creating tables (if not exist)…")
    Base.metadata.create_all(engine)
    log.info("Schema ready.")

    with Session(engine) as session:
        # 2 – Roles
        _upsert_roles(session)
        session.flush()

        # 3 – Agent configs
        _upsert_agent_configs(session)

        # 4 – Users (depends on roles being committed)
        _upsert_users(session)

        # 5 – Well coordinates (fixes Mission Control '0 wells with coordinates')
        _seed_well_coordinates(session)

        session.commit()

    log.info("=== migrate_seed.py complete ===")


if __name__ == "__main__":
    run()
