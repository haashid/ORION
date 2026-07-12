"""
backend/db/session.py
SQLAlchemy engine and session factory.
"""
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session

from dotenv import load_dotenv
load_dotenv()

# Construct DATABASE_URL from environment (set by Docker Compose or .env) or use a
# sensible local default for testing outside Docker.
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://orion:orion_dev@127.0.0.1:5432/orion"
)

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,           # reconnect after idle timeout
    pool_size=10,
    max_overflow=20,
    echo=False,                   # set to True for SQL debug output
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_session() -> Session:
    """Return a new SQLAlchemy session. Caller is responsible for close()."""
    return SessionLocal()


def get_db():
    """FastAPI dependency that yields a session and closes it on teardown."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
