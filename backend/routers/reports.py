"""
backend/routers/reports.py
PDF report generation for investigations and well production summaries.
Uses reportlab for lightweight, offline PDF generation.
"""
import io
import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from backend.auth.jwt_handler import get_current_user_role
from backend.db.session import SessionLocal
from backend.db.models import Investigation, ProductionHistory, Well

log = logging.getLogger(__name__)
router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _pdf_header(canvas, doc, title: str):
    """Draw ORION branded header on each PDF page."""
    from reportlab.lib.units import cm
    from reportlab.lib import colors
    canvas.saveState()
    canvas.setFillColor(colors.HexColor("#0a0e1a"))
    canvas.rect(0, doc.pagesize[1] - 2.5 * cm, doc.pagesize[0], 2.5 * cm, fill=1, stroke=0)
    canvas.setFillColor(colors.HexColor("#38bdf8"))
    canvas.setFont("Helvetica-Bold", 14)
    canvas.drawString(1.5 * cm, doc.pagesize[1] - 1.6 * cm, "⬡ ORION")
    canvas.setFillColor(colors.white)
    canvas.setFont("Helvetica", 10)
    canvas.drawString(4 * cm, doc.pagesize[1] - 1.6 * cm, "Engineering Decision Intelligence Platform")
    canvas.setFillColor(colors.HexColor("#64748b"))
    canvas.setFont("Helvetica", 8)
    canvas.drawRightString(doc.pagesize[0] - 1.5 * cm, doc.pagesize[1] - 1.6 * cm,
                           f"Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}")
    canvas.restoreState()


@router.get("/reports/investigation/{investigation_id_str}")
def export_investigation_pdf(
    investigation_id_str: str,
    current_user: dict = Depends(get_current_user_role),
    db: Session = Depends(get_db),
):
    """Export a completed investigation as a PDF report."""
    if investigation_id_str.lower() == "last":
        inv = db.query(Investigation).order_by(Investigation.investigation_id.desc()).first()
    else:
        try:
            investigation_id = int(investigation_id_str)
            inv = db.query(Investigation).filter(Investigation.investigation_id == investigation_id).first()
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid investigation ID")

    if not inv:
        raise HTTPException(status_code=404, detail="Investigation not found")
    if not current_user.get("is_admin") and inv.username != current_user.get("sub") and investigation_id_str.lower() != "last":
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.units import cm
        from reportlab.lib import colors
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.platypus import (
            SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
        )

        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=A4,
                                topMargin=3 * cm, bottomMargin=2 * cm,
                                leftMargin=1.5 * cm, rightMargin=1.5 * cm)

        styles = getSampleStyleSheet()
        title_style = ParagraphStyle("Title", parent=styles["Heading1"],
                                     textColor=colors.HexColor("#0f172a"), fontSize=22, spaceAfter=14)
        h2_style = ParagraphStyle("H2", parent=styles["Heading2"],
                                  textColor=colors.HexColor("#1e293b"), fontSize=14, spaceBefore=18, spaceAfter=8, fontName="Helvetica-Bold")
        body_style = ParagraphStyle("Body", parent=styles["Normal"],
                                    fontSize=11, leading=16, textColor=colors.HexColor("#334155"))

        verdict_colors = {
            "CONFIRMED": "#16a34a",
            "PLAUSIBLE": "#2563eb",
            "UNCERTAIN": "#d97706",
            "CONTRADICTED": "#dc2626",
            "VALIDATED": "#16a34a",
            "FLAGGED": "#dc2626"
        }
        
        # Parse JSON verdict if it exists
        verdict_data = {}
        if inv.verdict:
            try:
                import json
                verdict_data = json.loads(inv.verdict)
            except Exception:
                verdict_data = {"status": inv.verdict}
                
        status_raw = str(verdict_data.get("status", verdict_data.get("STATUS", "UNKNOWN"))).upper()
        verdict_color = verdict_colors.get(status_raw, "#64748b")
        
        # Determine confidence/P50 display
        conf_display = "—"
        if inv.confidence_score:
            conf_display = f"{inv.confidence_score*100:.1f}%"
        elif "physics_p50" in verdict_data:
            conf_display = f"P50: {verdict_data['physics_p50']:.1f} bbl/d"
        elif "PHYSICS_P50" in verdict_data:
            conf_display = f"P50: {verdict_data['PHYSICS_P50']:.1f} bbl/d"

        elements = []

        # Title
        elements.append(Paragraph(f"Investigation Report #{inv.investigation_id}", title_style))
        elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#e2e8f0"), spaceAfter=14))

        # Metadata table
        meta_data = [
            ["Asset / Well ID", inv.well_id or "—"],
            ["Role / Dept", inv.role_name or "—"],
            ["AI Model Engine", inv.model_used or "—"],
            ["Date Generated", inv.created_at.strftime("%B %d, %Y - %H:%M UTC") if inv.created_at else "—"],
            ["Final Verdict", status_raw],
            ["Physics / Confidence", conf_display],
        ]
        meta_table = Table(meta_data, colWidths=[4.5 * cm, 12.5 * cm])
        meta_table.setStyle(TableStyle([
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#475569")),
            ("TEXTCOLOR", (1, 4), (1, 4), colors.HexColor(verdict_color)),
            ("FONTNAME", (1, 4), (1, 4), "Helvetica-Bold"),
            ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.HexColor("#f8fafc"), colors.white]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ]))
        elements.append(meta_table)
        elements.append(Spacer(1, 0.5 * cm))

        from xml.sax.saxutils import escape

        # Question
        elements.append(Paragraph("1. Primary Engineering Query", h2_style))
        safe_question = escape(inv.question) if inv.question else "—"
        elements.append(Paragraph(safe_question, body_style))
        elements.append(Spacer(1, 0.5 * cm))

        # Answer
        elements.append(Paragraph("2. AI Analysis & Recommendation", h2_style))
        safe_answer = escape(inv.answer_text) if inv.answer_text else "No answer available."
        answer_text = safe_answer.replace("\n", "<br/>")
        
        # We put the answer inside a slightly shaded block for professional feel
        ans_table = Table([[Paragraph(answer_text, body_style)]], colWidths=[17 * cm])
        ans_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, 0), colors.HexColor("#f0fdfa")),
            ("BOX", (0, 0), (0, 0), 1, colors.HexColor("#ccfbf1")),
            ("TOPPADDING", (0, 0), (0, 0), 12),
            ("BOTTOMPADDING", (0, 0), (0, 0), 12),
            ("LEFTPADDING", (0, 0), (0, 0), 12),
            ("RIGHTPADDING", (0, 0), (0, 0), 12),
        ]))
        elements.append(ans_table)
        elements.append(Spacer(1, 0.5 * cm))

        # Investigation steps
        if inv.steps_json:
            elements.append(Paragraph("3. AI Reasoning Trace & Telemetry", h2_style))
            
            trace_data = [["Step Phase", "Status", "Telemetry Details"]]
            for step in inv.steps_json:
                step_name = step.get("step", "unknown").replace("_", " ").title()
                step_status = step.get("status", "").upper()
                detail = step.get("detail", step.get("message", "—"))
                
                # Format long details
                from xml.sax.saxutils import escape
                safe_detail = escape(str(detail)[:300])
                detail_p = Paragraph(safe_detail, ParagraphStyle("D", fontSize=9, leading=12, textColor=colors.HexColor("#475569")))
                status_color = colors.HexColor("#16a34a") if step_status == "DONE" else colors.HexColor("#dc2626") if step_status == "ERROR" else colors.HexColor("#94a3b8")
                
                trace_data.append([
                    Paragraph(f"<b>{step_name}</b>", ParagraphStyle("SN", fontSize=9, textColor=colors.HexColor("#334155"))),
                    Paragraph(f"<b>{step_status}</b>", ParagraphStyle("ST", fontSize=9, textColor=status_color)),
                    detail_p
                ])
                
            trace_table = Table(trace_data, colWidths=[5 * cm, 2.5 * cm, 9.5 * cm])
            trace_table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, 0), 9),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#334155")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]))
            elements.append(trace_table)

        doc.build(elements, onFirstPage=lambda c, d: _pdf_header(c, d, "Investigation Report"),
                  onLaterPages=lambda c, d: _pdf_header(c, d, "Investigation Report"))
        buf.seek(0)
        filename = f"orion_investigation_{inv.investigation_id}.pdf"
        return StreamingResponse(buf, media_type="application/pdf",
                                 headers={"Content-Disposition": f'attachment; filename="{filename}"'})

    except Exception as exc:
        log.error("PDF generation failed: %s", exc, exc_info=True)
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {exc}")


@router.get("/reports/well/{well_id}")
def export_well_report_pdf(
    well_id: str,
    current_user: dict = Depends(get_current_user_role),
    db: Session = Depends(get_db),
):
    """Export a well production summary as PDF."""
    well = db.query(Well).filter(Well.well_id == well_id).first()
    if not well:
        raise HTTPException(status_code=404, detail=f"Well '{well_id}' not found")

    history = (
        db.query(ProductionHistory)
        .filter(ProductionHistory.well_id == well_id)
        .order_by(ProductionHistory.date.desc())
        .limit(90)
        .all()
    )

    recent_investigations = (
        db.query(Investigation)
        .filter(Investigation.well_id == well_id)
        .order_by(Investigation.created_at.desc())
        .limit(5)
        .all()
    )

    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.units import cm
        from reportlab.lib import colors
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.platypus import (
            SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
        )

        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=A4,
                                topMargin=3 * cm, bottomMargin=2 * cm,
                                leftMargin=1.5 * cm, rightMargin=1.5 * cm)
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle("Title", parent=styles["Heading1"],
                                     textColor=colors.HexColor("#0ea5e9"), fontSize=18)
        h2_style = ParagraphStyle("H2", parent=styles["Heading2"],
                                  textColor=colors.HexColor("#334155"), fontSize=13)
        body_style = ParagraphStyle("Body", parent=styles["Normal"],
                                    fontSize=10, leading=14)

        elements = []
        elements.append(Paragraph(f"Well Report: {well_id}", title_style))
        elements.append(Spacer(1, 0.3 * cm))
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#e2e8f0")))
        elements.append(Spacer(1, 0.5 * cm))

        # Well metadata
        well_meta = [
            ["Well ID", well.well_id],
            ["Field", well.field_name or "—"],
            ["Type", well.well_type or "—"],
            ["Spud Date", str(well.spud_date) if well.spud_date else "—"],
            ["Coordinates", f"{well.latitude:.4f}°N, {well.longitude:.4f}°E"
             if well.latitude else "—"],
        ]
        mt = Table(well_meta, colWidths=[4 * cm, 13 * cm])
        mt.setStyle(TableStyle([
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#475569")),
            ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.HexColor("#f8fafc"), colors.white]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ]))
        elements.append(mt)
        elements.append(Spacer(1, 0.8 * cm))

        # Production history table
        if history:
            elements.append(Paragraph("Recent Production Data (last 90 records)", h2_style))
            elements.append(Spacer(1, 0.3 * cm))
            prod_headers = ["Date", "Oil (bbl/d)", "Water Cut (%)", "Gas (mscf/d)", "BHP (psi)"]
            prod_rows = [prod_headers]
            for h in history[:30]:  # cap at 30 for PDF length
                prod_rows.append([
                    str(h.date) if h.date else "—",
                    f"{h.oil_rate_bbl_day:.1f}" if h.oil_rate_bbl_day else "—",
                    f"{h.water_cut_pct:.1f}" if h.water_cut_pct else "—",
                    f"{h.gas_rate_mscf_day:.1f}" if h.gas_rate_mscf_day else "—",
                    f"{h.bottomhole_pressure_psi:.0f}" if h.bottomhole_pressure_psi else "—",
                ])
            pt = Table(prod_rows, colWidths=[3 * cm, 3.5 * cm, 3.5 * cm, 3.5 * cm, 3.5 * cm])
            pt.setStyle(TableStyle([
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0ea5e9")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#f8fafc"), colors.white]),
                ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#e2e8f0")),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ]))
            elements.append(pt)
            elements.append(Spacer(1, 0.8 * cm))

        # Recent investigations
        if recent_investigations:
            elements.append(Paragraph("Recent AI Investigations", h2_style))
            elements.append(Spacer(1, 0.3 * cm))
            for inv in recent_investigations:
                elements.append(Paragraph(
                    f"<b>{inv.created_at.strftime('%Y-%m-%d') if inv.created_at else '—'}</b>  "
                    f"[{inv.verdict or 'UNKNOWN'}]  {inv.question[:120]}",
                    ParagraphStyle("Inv", parent=styles["Normal"], fontSize=9, leading=13)
                ))
                elements.append(Spacer(1, 0.2 * cm))

        doc.build(elements,
                  onFirstPage=lambda c, d: _pdf_header(c, d, "Well Report"),
                  onLaterPages=lambda c, d: _pdf_header(c, d, "Well Report"))
        buf.seek(0)
        filename = f"orion_well_{well_id.replace('/', '-')}.pdf"
        return StreamingResponse(buf, media_type="application/pdf",
                                 headers={"Content-Disposition": f'attachment; filename="{filename}"'})

    except Exception as exc:
        log.error("Well PDF generation failed: %s", exc, exc_info=True)
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {exc}")
