"""
backend/routers/auth.py
Authentication endpoints: login, refresh, logout — per TDD §4.1.
Phase 6: adds refresh token persistence + audit logging.
"""
import logging
from datetime import datetime, timezone

import bcrypt
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.auth.jwt_handler import (
    create_token,
    create_refresh_token,
    hash_refresh_token,
    decode_token,
    get_current_user_role,
)
from backend.auth.rbac import load_agent_config
from backend.db.session import SessionLocal
from backend.db.models import User, Role, RefreshToken, AuditLog

log = logging.getLogger(__name__)
router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class LoginRequest(BaseModel):
    username: str
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


@router.post("/login")
def login(request: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate user, return access + refresh tokens."""
    user = db.query(User).filter(User.username == request.username).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")

    password_valid = bcrypt.checkpw(
        request.password.encode(),
        user.password_hash.encode(),
    )
    if not password_valid:
        raise HTTPException(status_code=401, detail="Invalid username or password")

    role = db.query(Role).filter(Role.role_id == user.role_id).first()
    role_name = role.role_name if role else "unknown"
    is_admin = role.is_admin if role else False

    access_token = create_token(user.username, role_name, is_admin)
    raw_refresh, refresh_hash, refresh_expires = create_refresh_token()

    rt = RefreshToken(
        username=user.username,
        token_hash=refresh_hash,
        expires_at=refresh_expires,
    )
    db.add(rt)

    # Audit log
    db.add(AuditLog(username=user.username, action="LOGIN", detail=f"role={role_name}"))
    db.commit()

    log.info("User %r logged in (role=%s, is_admin=%s)", user.username, role_name, is_admin)
    return {
        "access_token": access_token,
        "refresh_token": raw_refresh,
        "token_type": "bearer",
        "role": role_name,
        "is_admin": is_admin,
        "username": user.username,
    }


@router.post("/auth/refresh")
def refresh_access_token(request: RefreshRequest, db: Session = Depends(get_db)):
    """Exchange a valid refresh token for a new access token."""
    token_hash = hash_refresh_token(request.refresh_token)
    rt = db.query(RefreshToken).filter(
        RefreshToken.token_hash == token_hash,
        RefreshToken.revoked == False,
    ).first()

    if not rt:
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")

    if rt.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        rt.revoked = True
        db.commit()
        raise HTTPException(status_code=401, detail="Refresh token expired")

    user = db.query(User).filter(User.username == rt.username).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    role = db.query(Role).filter(Role.role_id == user.role_id).first()
    role_name = role.role_name if role else "unknown"
    is_admin = role.is_admin if role else False

    new_access_token = create_token(user.username, role_name, is_admin)
    log.info("Refresh token exchanged for user %r", user.username)
    return {
        "access_token": new_access_token,
        "token_type": "bearer",
        "role": role_name,
        "is_admin": is_admin,
        "username": user.username,
    }


@router.post("/logout")
def logout(
    request: RefreshRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user_role),
):
    """Revoke a refresh token on logout."""
    token_hash = hash_refresh_token(request.refresh_token)
    rt = db.query(RefreshToken).filter(RefreshToken.token_hash == token_hash).first()
    if rt:
        rt.revoked = True
    db.add(AuditLog(username=current_user["sub"], action="LOGOUT"))
    db.commit()
    return {"message": "Logged out"}


@router.get("/auth/me")
def me(current_user: dict = Depends(get_current_user_role)):
    """Return current user claims and RBAC agent config."""
    role_name = current_user.get("role", "unknown")
    try:
        agent_config = load_agent_config(role_name)
    except Exception as e:
        log.error("Failed to load agent config for role %s: %s", role_name, e)
        agent_config = {}

    return {
        "username": current_user.get("sub"),
        "role": role_name,
        "is_admin": current_user.get("is_admin", False),
        "agent_config": {
            "accessible_data": agent_config.get("accessible_data", []),
            "available_tools": agent_config.get("available_tools", []),
            "interaction_modes": agent_config.get("interaction_modes", []),
        }
    }
