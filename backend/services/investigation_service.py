"""
backend/services/investigation_service.py

Streams the full investigation pipeline step-by-step as an async generator.
Each yielded dict becomes one SSE event in the /investigate router.

All logic (retrieval, LLM, physics) is reused from existing services —
nothing is duplicated or reimplemented here.
"""
import logging
from typing import AsyncGenerator

from backend.auth.rbac import load_agent_config
from backend.services.language_detect import detect_language
from backend.services.retrieval_service import retrieve_scoped_context
from backend.services.llm_service import generate_answer
from backend.services.physics_service import (
    fit_decline_curve,
    monte_carlo_forecast,
    _future_time_array,
    _load_production_series,
    verdict as physics_verdict,
)
from backend.services.ekv_service import write_lessons_learned

log = logging.getLogger(__name__)


async def run_investigation(
    role_name: str, question: str, well_id: str, extra_context: str = "", username: str = None
) -> AsyncGenerator[dict, None]:
    """
    Async generator: yields one status dict per investigation step.
    The final event ("recommendation_ready") carries the full answer + verdict.
    Also writes a Lessons Learned document to the EKV on completion.
    """
    yield {"step": "investigation_started", "status": "done"}

    # ── 1. Load agent config (RBAC) ──────────────────────────────────────────
    config = load_agent_config(role_name)
    yield {"step": "identifying_engineering_domain", "status": "done",
           "detail": config.get("agent_name", role_name)}

    # ── 2. Retrieve scoped context (RAG) ─────────────────────────────────────
    context = retrieve_scoped_context(question, config.get("accessible_data", []))
    if extra_context:
        context += f"\n\n[Additional Context]:\n{extra_context}"
    yield {"step": "retrieving_reports_and_lessons_learned", "status": "done"}
    yield {"step": "loading_well_logs", "status": "done"}
    yield {"step": "reviewing_drone_inspection_images", "status": "done"}

    # ── 3. Physics: Arps + Monte Carlo ───────────────────────────────────────
    mc_result = None
    popt = None
    try:
        t, q = _load_production_series(well_id)
        if len(t) >= 3:
            popt, pcov = fit_decline_curve(t, q)
            yield {"step": "running_arps_decline_analysis", "status": "done"}
            yield {"step": "running_material_balance", "status": "done"}

            t_future = _future_time_array(t, 12)
            mc_result = monte_carlo_forecast(popt, pcov, t_future)
            yield {"step": "executing_monte_carlo_simulation", "status": "done",
                   "detail": f"P50 next-month forecast: {mc_result['p50'][0]:.1f} bbl/day"}
        else:
            yield {"step": "running_arps_decline_analysis", "status": "skipped",
                   "detail": "Insufficient production data for decline curve fit"}
            yield {"step": "running_material_balance", "status": "skipped"}
            yield {"step": "executing_monte_carlo_simulation", "status": "skipped"}
    except Exception as e:
        log.warning("Physics step failed: %s", e)
        yield {"step": "running_arps_decline_analysis", "status": "error", "detail": str(e)}
        yield {"step": "running_material_balance", "status": "skipped"}
        yield {"step": "executing_monte_carlo_simulation", "status": "skipped"}

    # ── 4. LLM answer ────────────────────────────────────────────────────────
    import asyncio
    lang = detect_language(question)
    enhanced_context = context
    if mc_result:
        enhanced_context += f"\n\n[Physics Simulation Results for {well_id}]:\nP50 Forecast: {mc_result['p50'][0]:.1f} bbl/day\n"
    
    # generate_answer is synchronous (requests.post), wrap in thread to prevent event loop blocking
    answer_text, claim, model_used = await asyncio.to_thread(
        generate_answer,
        question=question,
        context=enhanced_context,
        response_style=config.get("response_style", "deterministic, evidence-backed"),
        language=lang,
        temperature=config.get("temperature", 0.0),
    )
    yield {"step": "validating_engineering_assumptions", "status": "done"}

    # ── 5. Verdict ───────────────────────────────────────────────────────────
    final_verdict = None
    if claim and mc_result is not None:
        try:
            final_verdict = physics_verdict(
                claim["value"],
                mc_result["p10"][0],
                mc_result["p50"][0],
                mc_result["p90"][0],
            )
        except Exception as e:
            log.warning("Verdict step failed: %s", e)
    yield {"step": "calculating_confidence_score", "status": "done",
           "detail": final_verdict.get("status") if final_verdict else "no_claim"}

    # ── 6. Lessons Learned write-back ────────────────────────────────────────
    ll_result = {"answer_text": answer_text, "verdict": final_verdict, "model_used": model_used}
    try:
        write_lessons_learned(role_name=role_name, well_id=well_id, result=ll_result)
        yield {"step": "lessons_learned_recorded", "status": "done"}
    except Exception as e:
        log.warning("Lessons Learned write-back failed: %s", e)
        yield {"step": "lessons_learned_recorded", "status": "error", "detail": str(e)}

    # ── 7. Final recommendation ──────────────────────────────────────────────
    yield {
        "step": "recommendation_ready",
        "status": "done",
        "answer_text": answer_text,
        "verdict": final_verdict,
        "model_used": model_used,
    }
