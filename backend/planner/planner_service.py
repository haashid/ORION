from backend.auth.rbac import load_agent_config
from backend.services.language_detect import detect_language
from backend.services.retrieval_service import retrieve_scoped_context
from backend.services.llm_service import generate_answer
from backend.services.physics_service import validate_claim
from backend.services.ekv_service import write_lessons_learned  # real, not stub


def handle_query(role_name: str, question: str, well_id: str = None, is_admin: bool = False,
                 model_override: str = None, investigation: bool = False, extra_context: str = "",
                 chat_history: list = None, username: str = None, omniscient: bool = False):
    """
    Core Planner function that orchestrates RBAC, retrieval, LLM, and physics validation.
    Shared by /ask, /investigate (via investigation_service), and /voice.
    """
    # 1. Load configuration and apply RBAC
    config = load_agent_config(role_name)

    # 2. Retrieve scoped context
    context = retrieve_scoped_context(question, config.get("accessible_data", []), omniscient=omniscient)
    
    if extra_context:
        context = f"{extra_context}\n\n[Retrieved KB Context]:\n{context}"

    # 3. Detect Language
    lang = detect_language(question)

    # 4. Resolve Model Override (admin-only)
    effective_override = model_override if is_admin else None

    # 5. Generate Answer via LLM
    answer_text, claim, model_used = generate_answer(
        question=question,
        context=context,
        response_style=config.get("response_style", "professional"),
        language=lang,
        temperature=config.get("temperature", 0.0),
        admin_override=effective_override,
        chat_history=chat_history
    )

    # 6. Physics Validation
    verdict = None
    if claim:
        llm_well_id = claim.get("well_id") or well_id
        if llm_well_id:
            from backend.db.session import get_session
            from backend.db.models import Well
            session = get_session()
            
            # Check exact match
            well = session.query(Well).filter_by(well_id=llm_well_id).first()
            
            # If not found, try to normalize 15-9-F-5 to 15/9-F-5
            if not well and "-" in llm_well_id:
                normalized = llm_well_id.replace("-", "/", 1)
                well = session.query(Well).filter_by(well_id=normalized).first()
                if well:
                    llm_well_id = normalized
                    claim["well_id"] = normalized
                    
            well_exists = well is not None
            session.close()

            if not well_exists:
                verdict = {
                    "status": "flagged",
                    "explanation": f"The referenced well '{llm_well_id}' could not be confirmed in the database."
                }
                answer_text = (
                    f"I cannot provide a validated answer: the referenced well could not be confirmed "
                    f"in our records.\n\n[Original model response for reference only]:\n{answer_text}"
                )
            elif llm_well_id:
                verdict = validate_claim(well_id=llm_well_id, claim=claim)

    result = {
        "answer_text": answer_text,
        "verdict": verdict,
        "model_used": model_used
    }

    # 7. Knowledge Vault Write-back on investigation completion
    if investigation and (well_id or (claim and claim.get("well_id"))):
        try:
            target_well = claim.get("well_id") if claim else well_id
            write_lessons_learned(role_name=role_name, well_id=target_well, result=result)
        except Exception as e:
            import logging
            logging.getLogger(__name__).warning("write_lessons_learned failed: %s", e)

    return result
