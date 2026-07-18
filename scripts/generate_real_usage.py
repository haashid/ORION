"""
scripts/generate_real_usage.py
Generates real usage by calling the /api/v1/investigate endpoint
for all 7 agents with various questions (both English and Arabic).
"""
import asyncio
import httpx
import sys
import logging
from pathlib import Path
from datetime import timedelta

# Allow importing from backend
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from backend.auth.jwt_handler import create_token

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger(__name__)

ROLES = [
    "reservoir_engineer",
    "drilling_engineer",
    "production_engineer",
    "asset_manager",
    "exploration_geologist",
    "hse_officer",
    "maintenance_engineer"
]

QUESTIONS_EN = [
    "What is the current decline curve trajectory for this well?",
    "Is there any risk of water breakthrough happening soon?",
    "Check for pressure depletion anomalies.",
    "Recommend an intervention strategy for this producer.",
]

QUESTIONS_AR = [
    "ما هو مسار منحنى الانخفاض الحالي لهذه البئر؟",
    "هل هناك أي خطر لاندفاع المياه قريبًا؟",
    "تحقق من وجود شذوذ في نضوب الضغط.",
    "أوصي باستراتيجية تدخل لهذا المنتج.",
]

WELLS = ["15/9-F-4", "15/9-F-5", "15/9-F-1 C", "15/9-F-11", "15/9-F-12", "15/9-F-14"]

async def main():
    base_url = "http://localhost:8080"
    
    # Check if API is up
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(f"{base_url}/health")
            if resp.status_code != 200:
                log.error("API is not running at %s", base_url)
                return
    except Exception as e:
        log.error("API connection failed: %s", e)
        return

    # Generate token for each role and run investigations
    for role in ROLES:
        token = create_token(username=f"bot_{role}", role_name=role, is_admin=False)
        
        # Pick well and questions based on role just to spread them out
        well = WELLS[ROLES.index(role) % len(WELLS)]
        
        q_en = QUESTIONS_EN[ROLES.index(role) % len(QUESTIONS_EN)]
        q_ar = QUESTIONS_AR[(ROLES.index(role) + 1) % len(QUESTIONS_AR)]
        
        for q in [q_en, q_ar]:
            log.info(f"Triggering investigation for {role} on {well} with question: {q}")
            
            async with httpx.AsyncClient(timeout=300) as client:
                resp = await client.post(
                    f"{base_url}/api/v1/investigate",
                    params={"token": token},
                    data={"question": q, "well_id": well}
                )
                
                # Consume SSE stream
                async for line in resp.aiter_lines():
                    if line.startswith("data:"):
                        log.debug(line)
                        if "recommendation_ready" in line:
                            log.info(f"Finished investigation for {role}")

    log.info("Finished generating real usage.")

if __name__ == "__main__":
    asyncio.run(main())
