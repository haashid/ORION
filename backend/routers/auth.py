"""
backend/routers/auth.py
POST /login endpoint — validates credentials, returns JWT per TDD §10.
"""
import bcrypt
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.db.session import get_db
from backend.db.models import User, Role
from backend.auth.jwt_handler import create_token

router = APIRouter(tags=["auth"])


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    is_admin: bool


@router.post("/login", response_model=LoginResponse)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    """
    Authenticate a user and return a JWT.

    The JWT payload contains:
      - sub:      username
      - role:     role_name from the roles table
      - is_admin: is_admin flag from the roles table
      - exp:      expiry (8 hours from now)
    """
    # Look up user
    user: User | None = (
        db.query(User)
        .filter(User.username == request.username)
        .first()
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )

    # Verify password against bcrypt hash
    password_valid = bcrypt.checkpw(
        request.password.encode(),
        user.password_hash.encode(),
    )
    if not password_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )

    # Resolve role
    role: Role | None = db.query(Role).filter(Role.role_id == user.role_id).first()
    if role is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="User has no role assigned — contact administrator",
        )

    token = create_token(
        username=user.username,
        role_name=role.role_name,
        is_admin=role.is_admin,
    )

    return LoginResponse(
        access_token=token,
        token_type="bearer",
        role=role.role_name,
        is_admin=role.is_admin,
    )
