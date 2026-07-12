"""
tests/conftest.py
Shared pytest fixtures for ORION Phase 1 test suite.
Uses a separate test database to avoid touching production/dev data.
"""
import os
import sys
import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session
from fastapi.testclient import TestClient

# Force UTF-8 on stdout to avoid cp1252 encoding crashes on Windows with Arabic characters
if sys.stdout.encoding.lower() != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8')

# Point tests at a test database (same PG server, different db)
TEST_DB_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgresql://orion:orion_dev@127.0.0.1:5432/orion_test"
)

# Override DATABASE_URL before any backend module is imported
os.environ["DATABASE_URL"] = TEST_DB_URL

from backend.db.models import Base
from backend.db.session import engine as _default_engine
from backend.db.migrate_seed import run as migrate_and_seed


@pytest.fixture(scope="session")
def test_engine():
    """
    Create a test database engine.
    Creates all tables + seeds data once per test session.
    """
    # Create a fresh engine pointing to the test database
    eng = create_engine(TEST_DB_URL, pool_pre_ping=True)
    
    # Ensure database exists (connect to 'orion' db to create 'orion_test')
    # This is a best-effort; if orion_test doesn't exist, create it.
    try:
        conn_url = TEST_DB_URL.rsplit("/", 1)[0] + "/orion"
        admin_eng = create_engine(conn_url, isolation_level="AUTOCOMMIT")
        with admin_eng.connect() as conn:
            result = conn.execute(
                text("SELECT 1 FROM pg_database WHERE datname='orion_test'")
            )
            if not result.fetchone():
                conn.execute(text("CREATE DATABASE orion_test"))
        admin_eng.dispose()
    except Exception:
        pass  # database may already exist or we may not have CREATE DATABASE privs

    # Tables are manually seeded for this test run
    Base.metadata.drop_all(eng)
    Base.metadata.create_all(eng)

    # Monkey-patch the session engine used by migrate_seed
    import backend.db.session as session_module
    import backend.db.migrate_seed as migrate_module
    
    original_session_engine = session_module.engine
    original_migrate_engine = getattr(migrate_module, "engine", None)
    
    session_module.engine = eng
    migrate_module.engine = eng

    try:
        migrate_and_seed()
    except Exception as e:
        print(f"Error seeding test database: {e}")

    # Seed mock well and production history data for LLM integration test
    from ingestion.parse_production import run as parse_prod
    try:
        parse_prod()
    except FileNotFoundError:
        print("Volve dataset not found, falling back to mock data.")
        from backend.db.models import Well, ProductionHistory
        from datetime import date, timedelta
        with Session(eng) as session:
            if not session.query(Well).filter_by(well_id="15/9-F-4").first():
                w = Well(well_id="15/9-F-4", field_name="Volve")
                session.add(w)
                # Add 24 months of production data
                start_date = date(2020, 1, 1)
                history = []
                for i in range(24):
                    rate = 1000 / (1 + 0.1 * i)
                    history.append(ProductionHistory(well_id="15/9-F-4", date=start_date + timedelta(days=30*i), oil_rate_bbl_day=rate))
                session.add_all(history)
                session.commit()

    yield eng

    # Restore original engine
    session_module.engine = original_session_engine
    if original_migrate_engine is not None:
        migrate_module.engine = original_migrate_engine
    eng.dispose()


@pytest.fixture
def db_session(test_engine):
    """Provide a database session for each test, rolled back after."""
    with Session(test_engine) as session:
        yield session


@pytest.fixture(scope="session")
def app_client(test_engine):
    """FastAPI test client with test database wired in."""
    import backend.db.session as session_module
    original_engine = session_module.engine

    session_module.engine = test_engine
    # Patch SessionLocal to use test engine
    from sqlalchemy.orm import sessionmaker
    session_module.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

    from backend.main import app
    from backend.db.session import get_db

    def override_get_db():
        db = session_module.SessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    client = TestClient(app, raise_server_exceptions=True)
    yield client

    app.dependency_overrides.clear()
    session_module.engine = original_engine
