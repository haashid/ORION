"""
backend/auth/jwt_handler.py
JWT creation and decoding, exactly per TDD §4.1.
"""
import os
from datetime import datetime, timedelta, timezone

import jwt

# Use environment variable in production; dev default per TDD §4.1
SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "dev-only-change-in-real-deployment")
ALGORITHM = "HS256"
TOKEN_EXPIRE_HOURS = 8


def create_token(username: str, role_name: str, is_admin: bool) -> str:
    """
    Create a signed JWT with sub/role/is_admin/exp claims.

    Args:
        username:  The authenticated user's username.
        role_name: The user's resolved role (from roles table).
        is_admin:  Whether the user has admin privileges.

    Returns:
        Encoded JWT string.
    """
    payload = {
        "sub": username,
        "role": role_name,
        "is_admin": is_admin,
        "exp": datetime.now(timezone.utc) + timedelta(hours=TOKEN_EXPIRE_HOURS),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    """
    Decode and validate a JWT.

    Args:
        token: Encoded JWT string.

    Returns:
        Decoded payload dict.

    Raises:
        jwt.ExpiredSignatureError: If the token has expired.
        jwt.InvalidTokenError:    If the token is invalid.
    """
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])

from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

security = HTTPBearer()

def get_current_user_role(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        payload = decode_token(credentials.credentials)
        return {
            "sub": payload.get("sub"),
            "role": payload.get("role"),
            "is_admin": payload.get("is_admin", False)
        }
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
