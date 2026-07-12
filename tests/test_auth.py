"""
tests/test_auth.py
Tests for POST /login endpoint.
Covers: admin user, two non-admin users from different roles.
Verifies JWT claims (role + is_admin) by decoding the returned token.
"""
import pytest
import jwt as pyjwt
from fastapi.testclient import TestClient


# JWT secret must match the one used during token creation
JWT_SECRET = "dev-only-change-in-real-deployment"
JWT_ALGORITHM = "HS256"


def _decode_token(token: str) -> dict:
    """Decode JWT without verifying expiry (for testing claim content)."""
    return pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])


class TestLoginSuccess:
    """POST /login with valid credentials should return 200 + valid JWT."""

    def test_login_admin_user(self, app_client: TestClient):
        """orion_admin should get is_admin=True in JWT."""
        resp = app_client.post("/api/v1/login", json={
            "username": "orion_admin",
            "password": "orion_admin_pass",
        })
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        assert data["is_admin"] is True

        # Decode and verify JWT claims
        claims = _decode_token(data["access_token"])
        assert claims["sub"] == "orion_admin"
        assert claims["is_admin"] is True
        assert "role" in claims
        assert "exp" in claims

    def test_login_reservoir_engineer_user(self, app_client: TestClient):
        """reservoir_engineer_user should get is_admin=False, role=reservoir_engineer."""
        resp = app_client.post("/api/v1/login", json={
            "username": "reservoir_engineer_user",
            "password": "reservoir_engineer_user_pass",
        })
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data["is_admin"] is False
        assert data["role"] == "reservoir_engineer"

        claims = _decode_token(data["access_token"])
        assert claims["sub"] == "reservoir_engineer_user"
        assert claims["role"] == "reservoir_engineer"
        assert claims["is_admin"] is False

    def test_login_hse_officer_user(self, app_client: TestClient):
        """hse_officer_user should get is_admin=False, role=hse_officer."""
        resp = app_client.post("/api/v1/login", json={
            "username": "hse_officer_user",
            "password": "hse_officer_user_pass",
        })
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data["is_admin"] is False
        assert data["role"] == "hse_officer"

        claims = _decode_token(data["access_token"])
        assert claims["role"] == "hse_officer"

    def test_login_production_engineer_admin(self, app_client: TestClient):
        """production_engineer_admin should get is_admin=True."""
        resp = app_client.post("/api/v1/login", json={
            "username": "production_engineer_admin",
            "password": "production_engineer_admin_pass",
        })
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data["is_admin"] is True

        claims = _decode_token(data["access_token"])
        assert claims["is_admin"] is True

    def test_login_drilling_engineer_user(self, app_client: TestClient):
        """drilling_engineer_user should return correct role claim."""
        resp = app_client.post("/api/v1/login", json={
            "username": "drilling_engineer_user",
            "password": "drilling_engineer_user_pass",
        })
        assert resp.status_code == 200
        data = resp.json()
        assert data["role"] == "drilling_engineer"


class TestLoginFailure:
    """POST /login with invalid credentials should return 401."""

    def test_wrong_password(self, app_client: TestClient):
        resp = app_client.post("/api/v1/login", json={
            "username": "orion_admin",
            "password": "totally_wrong_password",
        })
        assert resp.status_code == 401

    def test_unknown_username(self, app_client: TestClient):
        resp = app_client.post("/api/v1/login", json={
            "username": "nonexistent_user",
            "password": "any_password",
        })
        assert resp.status_code == 401

    def test_empty_password(self, app_client: TestClient):
        resp = app_client.post("/api/v1/login", json={
            "username": "orion_admin",
            "password": "",
        })
        assert resp.status_code == 401


class TestHealthEndpoint:
    """GET /health should return 200."""

    def test_health_ok(self, app_client: TestClient):
        resp = app_client.get("/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "ok"
        assert data["phase"] == 4
