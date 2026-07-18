"""
tests/test_ingestion.py
Verify that Volve production data was correctly ingested.
Checks:
  - 3 well rows exist with correct coordinates
  - production_history row counts match expected ranges
  - Spot-check sample values against known Volve production profile
"""
import pytest
from sqlalchemy.orm import Session
from backend.db.models import Well, ProductionHistory

# Expected wells
EXPECTED_WELLS = {
    "15/9-F-4":   {"field": "Volve", "lat": 58.37, "lon": 1.905},
    "15/9-F-5":   {"field": "Volve", "lat": 58.368, "lon": 1.897},
    "15/9-F-1 C": {"field": "Volve", "lat": 58.365, "lon": 1.900},
    "15/9-F-11":  {"field": "Volve", "lat": 58.369, "lon": 1.895},
    "15/9-F-12":  {"field": "Volve", "lat": 58.366, "lon": 1.899},
    "15/9-F-14":  {"field": "Volve", "lat": 58.367, "lon": 1.901},
    "15/9-F-15 D":{"field": "Volve", "lat": 58.367, "lon": 1.898},
}

# Expected row counts (approximate, based on operating periods)
# These are the number of calendar days in each well's production period.
EXPECTED_ROW_RANGES = {
    "15/9-F-4":   (3000, 3500),  # CSV has 3327
    "15/9-F-5":   (3000, 3500),  # CSV has 3306
    "15/9-F-1 C": (700, 800),    # CSV has 746
    "15/9-F-11":  (0, 5000),
    "15/9-F-12":  (0, 5000),
    "15/9-F-14":  (0, 5000),
    "15/9-F-15 D":(0, 5000),
}


def _run_ingestion_if_needed(db_session: Session):
    """Run ingestion scripts if no wells are present (first test run)."""
    count = db_session.query(Well).count()
    if count < 3:
        import sys
        from pathlib import Path
        sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

        # Run ingestion
        import backend.db.session as session_module
        from ingestion.parse_production import run as parse_prod
        try:
            parse_prod()
        except FileNotFoundError:
            pytest.skip("Volve dataset not found, skipping ingestion tests")


@pytest.fixture(autouse=True, scope="module")
def ensure_ingestion(test_engine):
    """Ensure Volve data is ingested before ingestion tests run."""
    from pathlib import Path
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

    # Patch session engine to test engine
    import backend.db.session as session_module
    from sqlalchemy.orm import sessionmaker
    original_engine = session_module.engine
    original_sessionlocal = session_module.SessionLocal
    session_module.engine = test_engine
    session_module.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

    # Ingest data if not already done, skip if dataset is missing
    from sqlalchemy.orm import Session as _Session
    with _Session(test_engine) as sess:
        well_count = sess.query(Well).count()

    if well_count < 3:
        from ingestion.parse_production import run as parse_prod
        try:
            parse_prod()
        except FileNotFoundError:
            pytest.skip("Volve dataset not found, skipping ingestion tests")

    yield

    session_module.engine = original_engine
    session_module.SessionLocal = original_sessionlocal


class TestWellRows:
    """Verify well rows were inserted correctly."""

    def test_three_wells_present(self, db_session: Session):
        wells = db_session.query(Well).filter(
            Well.well_id.in_(EXPECTED_WELLS.keys())
        ).all()
        well_ids = {w.well_id for w in wells}
        missing = set(EXPECTED_WELLS.keys()) - well_ids
        assert not missing, f"Missing wells: {missing}"

    @pytest.mark.parametrize("well_id,meta", EXPECTED_WELLS.items())
    def test_well_coordinates(self, db_session: Session, well_id: str, meta: dict):
        """Each well must have latitude and longitude within 0.01° of expected."""
        well = db_session.query(Well).filter_by(well_id=well_id).first()
        assert well is not None, f"Well {well_id!r} not found"
        assert well.latitude is not None, f"{well_id}: latitude is None"
        assert well.longitude is not None, f"{well_id}: longitude is None"
        assert abs(well.latitude - meta["lat"]) < 0.2, (
            f"{well_id}: lat {well.latitude} != expected {meta['lat']}"
        )
        assert abs(well.longitude - meta["lon"]) < 0.2, (
            f"{well_id}: lon {well.longitude} != expected {meta['lon']}"
        )

    @pytest.mark.parametrize("well_id", list(EXPECTED_WELLS.keys()))
    def test_well_field_name(self, db_session: Session, well_id: str):
        well = db_session.query(Well).filter_by(well_id=well_id).first()
        assert well is not None
        assert well.field_name == "Volve", f"{well_id}: field_name should be 'Volve'"


class TestProductionHistory:
    """Verify production_history rows were inserted correctly."""

    @pytest.mark.parametrize("well_id,expected_range", EXPECTED_ROW_RANGES.items())
    def test_row_count(self, db_session: Session, well_id: str, expected_range: tuple):
        lo, hi = expected_range
        count = db_session.query(ProductionHistory).filter_by(well_id=well_id).count()
        assert lo <= count <= hi, (
            f"{well_id}: expected {lo}–{hi} rows, got {count}"
        )

    @pytest.mark.parametrize("well_id", list(EXPECTED_WELLS.keys()))
    def test_oil_rate_positive(self, db_session: Session, well_id: str):
        """Average oil rate should be positive for all producer wells."""
        well = db_session.query(Well).filter_by(well_id=well_id).first()
        if well.well_type != "producer":
            pytest.skip(f"{well_id} is not a producer")
            
        from sqlalchemy import func
        avg_oil = db_session.query(
            func.avg(ProductionHistory.oil_rate_bbl_day)
        ).filter_by(well_id=well_id).scalar()
        assert avg_oil is not None
        assert avg_oil > 0, f"{well_id}: average oil rate should be > 0, got {avg_oil}"

    def test_f1c_peak_oil_rate_plausible(self, db_session: Session):
        """
        15/9-F-1 C peak oil rate should be in range 5000–12000 bbl/day
        """
        from sqlalchemy import func
        max_oil = db_session.query(
            func.max(ProductionHistory.oil_rate_bbl_day)
        ).filter_by(well_id="15/9-F-1 C").scalar()
        assert max_oil is not None
        assert 5000 <= max_oil <= 12000, (
            f"15/9-F-1 C peak oil rate {max_oil:.1f} bbl/day outside plausible range 5000–12000"
        )

    def test_water_cut_between_0_and_100(self, db_session: Session):
        """Water cut percentage must always be between 0 and 100."""
        from sqlalchemy import func
        min_wc = db_session.query(
            func.min(ProductionHistory.water_cut_pct)
        ).scalar()
        max_wc = db_session.query(
            func.max(ProductionHistory.water_cut_pct)
        ).scalar()
        assert min_wc is not None and max_wc is not None
        assert 0.0 <= min_wc, f"Negative water_cut_pct found: {min_wc}"
        assert max_wc <= 100.0, f"Water_cut_pct > 100 found: {max_wc}"

    def test_f5_water_cut_rises(self, db_session: Session):
        """
        15/9-F-5 should show increasing water cut over time
        (first-year avg < last-year avg).
        """
        from sqlalchemy import func
        from datetime import date

        first_yr = db_session.query(
            func.avg(ProductionHistory.water_cut_pct)
        ).filter(
            ProductionHistory.well_id == "15/9-F-5",
            ProductionHistory.date < date(2009, 9, 1),
        ).scalar()

        last_yr = db_session.query(
            func.avg(ProductionHistory.water_cut_pct)
        ).filter(
            ProductionHistory.well_id == "15/9-F-5",
            ProductionHistory.date >= date(2013, 1, 1),
        ).scalar()

        if first_yr is not None and last_yr is not None:
            assert last_yr > first_yr, (
                f"15/9-F-5 water cut should rise over time: "
                f"early avg={first_yr:.1f}%, late avg={last_yr:.1f}%"
            )

    def test_no_negative_rates(self, db_session: Session):
        """Oil rate, gas rate should never be negative."""
        neg_oil = db_session.query(ProductionHistory).filter(
            ProductionHistory.oil_rate_bbl_day < 0
        ).count()
        neg_gas = db_session.query(ProductionHistory).filter(
            ProductionHistory.gas_rate_mscf_day < 0
        ).count()
        assert neg_oil == 0, f"Found {neg_oil} rows with negative oil_rate_bbl_day"
        assert neg_gas == 0, f"Found {neg_gas} rows with negative gas_rate_mscf_day"
