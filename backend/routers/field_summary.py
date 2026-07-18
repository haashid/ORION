"""
backend/routers/field_summary.py

GET /api/v1/field-summary — Returns field-level aggregate physics + production metrics.
Used by the Mission Control page to display real-time-style KPIs.
"""
import logging
from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.auth.jwt_handler import get_current_user_role
from backend.db.session import SessionLocal
from backend.db.models import Well, ProductionHistory, DroneFinding, Investigation, AuditLog

log = logging.getLogger(__name__)
router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/field-summary")
def get_field_summary(
    current_user: dict = Depends(get_current_user_role),
    db: Session = Depends(get_db),
):
    """
    Returns aggregate field-level production metrics for Mission Control KPI panel.

    Physics metrics computed from real ProductionHistory records:
    - Total current oil rate (bbl/day) — sum of the most recent record per producing well
    - Field water cut (%) — production-weighted average of latest water_cut_pct
    - Field GOR (mscf/bbl) — ratio of gas_rate_mscf_day to oil_rate_bbl_day
    - Avg bottomhole pressure (psi) — mean of latest BHP per well
    - Well-count breakdown (producers vs injectors)
    - Latest drone finding count
    - Recent investigation count
    """
    try:
        # ── Wells ──────────────────────────────────────────────────────────────
        wells = db.query(Well).all()
        total_wells = len(wells)
        producers = [w for w in wells if w.well_type in ("production", "producer")]
        injectors = [w for w in wells if w.well_type in ("injection", "injector")]

        # ── Latest production record per well ─────────────────────────────────
        # Use a subquery: for each well_id, get the max date, then join back.
        sub = (
            db.query(
                ProductionHistory.well_id,
                func.max(ProductionHistory.date).label("max_date"),
            )
            .group_by(ProductionHistory.well_id)
            .subquery()
        )
        latest_records = (
            db.query(ProductionHistory)
            .join(
                sub,
                (ProductionHistory.well_id == sub.c.well_id)
                & (ProductionHistory.date == sub.c.max_date),
            )
            .all()
        )

        # Compute field-level KPIs from latest records
        total_oil_rate = 0.0
        total_gas_rate = 0.0
        total_water_cut = 0.0
        total_bhp = 0.0
        bhp_count = 0
        oil_producing_wells = 0

        latest_by_well = {}
        for rec in latest_records:
            latest_by_well[rec.well_id] = rec
            if rec.oil_rate_bbl_day and rec.oil_rate_bbl_day > 0:
                total_oil_rate += rec.oil_rate_bbl_day
                oil_producing_wells += 1
            if rec.gas_rate_mscf_day and rec.gas_rate_mscf_day > 0:
                total_gas_rate += rec.gas_rate_mscf_day
            if rec.water_cut_pct is not None:
                total_water_cut += rec.water_cut_pct
            if rec.bottomhole_pressure_psi and rec.bottomhole_pressure_psi > 0:
                total_bhp += rec.bottomhole_pressure_psi
                bhp_count += 1

        n_latest = len(latest_records)
        avg_water_cut = (total_water_cut / n_latest) if n_latest > 0 else 0.0
        avg_bhp = (total_bhp / bhp_count) if bhp_count > 0 else 0.0
        gor = (total_gas_rate / total_oil_rate) if total_oil_rate > 0 else 0.0

        # ── Data coverage ─────────────────────────────────────────────────────
        all_history = db.query(ProductionHistory).order_by(ProductionHistory.date).all()
        first_date = str(all_history[0].date) if all_history else None
        last_date = str(all_history[-1].date) if all_history else None
        total_records = len(all_history)

        # ── Drone findings ─────────────────────────────────────────────────────
        drone_findings = db.query(DroneFinding).all()
        total_drone_findings = len(drone_findings)

        # ── Investigations ─────────────────────────────────────────────────────
        total_investigations = db.query(Investigation).count()
        recent_investigations = (
            db.query(Investigation)
            .order_by(Investigation.created_at.desc())
            .limit(5)
            .all()
        )
        recent_inv_list = [
            {
                "investigation_id": inv.investigation_id,
                "well_id": inv.well_id,
                "question": (inv.question[:80] + "…") if inv.question and len(inv.question) > 80 else inv.question,
                "verdict": inv.verdict,
                "confidence_score": inv.confidence_score,
                "created_at": str(inv.created_at),
            }
            for inv in recent_investigations
        ]

        # ── Per-well latest production for well status cards ──────────────────
        well_statuses = []
        for w in wells:
            rec = latest_by_well.get(w.well_id)
            well_statuses.append({
                "well_id": w.well_id,
                "field_name": w.field_name,
                "well_type": w.well_type,
                "latitude": w.latitude,
                "longitude": w.longitude,
                "spud_date": str(w.spud_date) if w.spud_date else None,
                "oil_rate_bbl_day": rec.oil_rate_bbl_day if rec else None,
                "water_cut_pct": rec.water_cut_pct if rec else None,
                "gas_rate_mscf_day": rec.gas_rate_mscf_day if rec else None,
                "bottomhole_pressure_psi": rec.bottomhole_pressure_psi if rec else None,
                "last_data_date": str(rec.date) if rec else None,
            })

        return {
            "generated_at": datetime.utcnow().isoformat() + "Z",
            "field": {
                "name": "Volve",
                "location": "Eastern Province, Saudi Arabia (Volve Dataset)",
                "total_wells": total_wells,
                "producers": len(producers),
                "injectors": len(injectors),
            },
            "production_kpis": {
                "total_oil_rate_bbl_day": round(total_oil_rate, 1),
                "total_gas_rate_mscf_day": round(total_gas_rate, 1),
                "avg_water_cut_pct": round(avg_water_cut, 1),
                "field_gor_mscf_per_bbl": round(gor, 4),
                "avg_bhp_psi": round(avg_bhp, 1),
                "oil_producing_wells": oil_producing_wells,
            },
            "data_coverage": {
                "first_date": first_date,
                "last_date": last_date,
                "total_records": total_records,
            },
            "operations": {
                "total_drone_findings": total_drone_findings,
                "total_investigations": total_investigations,
            },
            "recent_investigations": recent_inv_list,
            "well_statuses": well_statuses,
        }

    except Exception as exc:
        log.error("field-summary error: %s", exc, exc_info=True)
        raise
