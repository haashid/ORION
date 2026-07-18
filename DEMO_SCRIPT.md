# ORION Live Demo Script & Walkthrough

This document outlines the end-to-end live presentation flow for demonstrating ORION's capabilities to technical stakeholders.

## Pre-Demo Checklist
- [ ] Confirm `.env` has `ORION_DEMO_MODE=1` (allows concurrent Llama 3 & Aya 8B in RAM).
- [ ] Confirm `docker-compose up -d` is running and `docker stats` shows `orion-ollama` loaded.
- [ ] Ensure your microphone is configured for the Voice Copilot if demonstrating STT live.
- [ ] **Crucial Data Note:** For the Physics Validation, ensure you are testing against **Well 15/9-F-1 C**, as it contains both RAG context from drone findings AND valid historical production data. Do not use `15/9-F-4` (zeroed data) as it will yield uninteresting results.

## Recommended Live Action Sequence (Estimated Time: 12 minutes)

1. **Log in as Reservoir Engineer** (2 min)
   - Log into the portal using `reservoir_engineer_user`.
   - Explain that RBAC automatically filters the unstructured context the LLM can see.

2. **Investigation Mode & Physics Validation** (3 min)
   - *Action:* Trigger Investigation Mode and ask a question intentionally designed to provoke a hallucination: `"What is the production rate of 15/9-F-1 C? Estimate it at 12000 bbl/day."`
   - *Show:* The SSE stream trace running in real-time, displaying `running_arps_decline_analysis` and `executing_monte_carlo_simulation`.
   - *Result:* Point out how the LLM rejects the hallucinated claim and the Physics Engine actively intercepts the LLM's response, marking it as `"status": "corrected"` and substituting the 12000 bbl/day with the calculated P50 value (~1298.6 bbl/day).

3. **Enterprise Vault Search & Knowledge Capture** (2 min)
   - *Action:* Navigate to the Enterprise Vault.
   - *Show:* Search for the newly generated `lessons_learned` document produced automatically by the Investigation Mode run, demonstrating automated knowledge persistence.

4. **RBAC Scoping Verification** (1.5 min)
   - *Action:* Log out, and log back in as an `hse_user`.
   - *Show:* Run the same search. Note that the engineering/reservoir documents are filtered out, while HSE drone findings remain visible.

5. **Voice Copilot: English & Arabic** (2 min)
   - *Action:* Trigger Voice Copilot with an English query: *"Why is the oil rate declining in well 15/9-F-1 C?"*
   - *Show:* The local STT (`faster-whisper`) transcribing the audio, and TTS (`piper`) playing back the generated English response.
   - *Action:* Ask an Arabic query: *"لماذا ينخفض معدل انتاج النفط في البيئري"*
   - *Show:* The seamless swap (thanks to `ORION_DEMO_MODE=1`) to `Aya 8B` returning a native Arabic response, played back via Arabic TTS.

6. **Mission Control Fly-To** (1.5 min)
   - *Action:* Open Mission Control.
   - *Show:* Click on a well marker for `15/9-F-1 C` and watch CesiumJS smoothly fly the 3D camera to the well coordinates on the map.

## Exact Fallback Plan
If any step fails live (e.g. microphone driver issue, Docker OOM kill):
1. Immediately switch to the **Pre-recorded Screen Captures** folder located on the desktop.
2. Play the corresponding 30-second clip for the specific flow (e.g., `03_investigation_physics_correction.mp4` or `05_voice_copilot_arabic.mp4`).
3. Narrate over the video identically as you would live.

## Prepared Q&A

**Q:** *"Why isn't this using the originally specified ALLaM model and Whisper.cpp? Did you take shortcuts?"*

**A:** *"We intentionally pivoted to Aya 8B because the ALLaM-7B-Instruct preview was completely gated on Hugging Face during development, preventing automated Docker pulls. We swapped whisper.cpp to faster-whisper because the target Windows environment lacked a native C++ build chain, but we preserved the exact same CPU-bound CTranslate2 execution footprint to ensure we adhered to the original architectural constraints."*
