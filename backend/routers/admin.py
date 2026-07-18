"""
backend/routers/admin.py
Admin-only API endpoints — gated by require_admin dependency.
Phase 6: users list, agent config editor, audit log, health summary.
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.auth.jwt_handler import require_admin
from backend.db.session import SessionLocal
from backend.db.models import User, Role, AgentConfig, AuditLog, Investigation

log = logging.getLogger(__name__)
router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ─── Users ────────────────────────────────────────────────────────────────────

@router.get("/admin/users")
def list_users(
    _admin: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """List all users with their roles (read-only)."""
    users = db.query(User).join(Role, User.role_id == Role.role_id, isouter=True).all()
    return [
        {
            "user_id": u.user_id,
            "username": u.username,
            "role_name": u.role.role_name if u.role else "—",
            "is_admin": u.role.is_admin if u.role else False,
        }
        for u in users
    ]


@router.get("/admin/roles")
def list_roles(
    _admin: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """List all available roles in the system."""
    roles = db.query(Role).all()
    return [
        {
            "role_id": r.role_id,
            "role_name": r.role_name,
            "agent_config_key": r.agent_config_key,
            "is_admin": r.is_admin,
        }
        for r in roles
    ]


class UserRoleUpdate(BaseModel):
    role_id: int


@router.patch("/admin/users/{user_id}/role")
def update_user_role(
    user_id: int,
    update: UserRoleUpdate,
    _admin: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Change a user's assigned role."""
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    role = db.query(Role).filter(Role.role_id == update.role_id).first()
    if not role:
        raise HTTPException(status_code=400, detail="Invalid role_id")
        
    user.role_id = update.role_id
    db.commit()
    log.info("Admin updated role for user %s to role_id %s", user.username, role.role_id)
    return {"message": "Role updated successfully"}


# ─── Agent Configuration ──────────────────────────────────────────────────────

@router.get("/admin/agents")
def list_agents(
    _admin: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """List all agent configurations."""
    agents = db.query(AgentConfig).all()
    return [
        {
            "config_key": a.config_key,
            "agent_name": a.agent_name,
            "temperature": a.temperature,
            "accessible_data": a.accessible_data,
            "restricted_data": a.restricted_data,
            "available_tools": a.available_tools,
            "interaction_modes": a.interaction_modes,
            "response_style": a.response_style,
        }
        for a in agents
    ]


class AgentConfigUpdate(BaseModel):
    temperature: Optional[float] = None
    response_style: Optional[str] = None
    accessible_data: Optional[list] = None
    available_tools: Optional[list] = None
    interaction_modes: Optional[list] = None


@router.patch("/admin/agents/{config_key}")
def update_agent_config(
    config_key: str,
    update: AgentConfigUpdate,
    _admin: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Patch an agent's configuration. Only provided fields are updated."""
    agent = db.query(AgentConfig).filter(AgentConfig.config_key == config_key).first()
    if not agent:
        raise HTTPException(status_code=404, detail=f"Agent config '{config_key}' not found")

    if update.temperature is not None:
        agent.temperature = update.temperature
    if update.response_style is not None:
        agent.response_style = update.response_style
    if update.accessible_data is not None:
        agent.accessible_data = update.accessible_data
    if update.available_tools is not None:
        agent.available_tools = update.available_tools
    if update.interaction_modes is not None:
        agent.interaction_modes = update.interaction_modes

    db.commit()
    log.info("Admin updated agent config: %s", config_key)
    return {"message": f"Agent '{config_key}' updated", "config_key": config_key}


# ─── Audit Logs ───────────────────────────────────────────────────────────────

@router.get("/admin/logs")
def get_audit_logs(
    limit: int = Query(100, ge=1, le=500),
    action: Optional[str] = Query(None),
    _admin: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Get recent audit log entries, optionally filtered by action."""
    q = db.query(AuditLog)
    if action:
        q = q.filter(AuditLog.action == action.upper())
    logs = q.order_by(AuditLog.created_at.desc()).limit(limit).all()
    return [
        {
            "log_id": l.log_id,
            "username": l.username,
            "action": l.action,
            "detail": l.detail,
            "created_at": l.created_at.isoformat() if l.created_at else None,
        }
        for l in logs
    ]


# ─── Summary / Health ─────────────────────────────────────────────────────────

@router.get("/admin/summary")
def admin_summary(
    _admin: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Dashboard summary for Admin Panel."""
    import os
    total_users = db.query(User).count()
    total_investigations = db.query(Investigation).count()
    recent_logins = db.query(AuditLog).filter(AuditLog.action == "LOGIN")\
        .order_by(AuditLog.created_at.desc()).limit(10).all()

    return {
        "total_users": total_users,
        "total_investigations": total_investigations,
        "ollama_host": os.getenv("OLLAMA_HOST", "http://localhost:11434"),
        "demo_mode": os.getenv("ORION_DEMO_MODE", "0") == "1",
        "recent_logins": [
            {"username": l.username, "created_at": l.created_at.isoformat() if l.created_at else None}
            for l in recent_logins
        ],
    }
