"""
backend/config.py
Global configuration for ORION backend.
All values sourced from environment variables; defaults are dev-only.
"""
import os

# Database
DATABASE_URL: str = os.getenv(
    "DATABASE_URL",
    "postgresql://orion:orion_dev@localhost:5432/orion"
)

# JWT
JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "dev-only-change-in-real-deployment")

# ChromaDB
CHROMADB_HOST: str = os.getenv("CHROMADB_HOST", "localhost")
CHROMADB_PORT: int = int(os.getenv("CHROMADB_PORT", "8000"))

# Ollama
OLLAMA_HOST: str = os.getenv("OLLAMA_HOST", "http://localhost:11434")

# Feature flags
LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
