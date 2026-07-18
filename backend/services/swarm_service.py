import os
import json
import logging
import asyncio
import httpx

logger = logging.getLogger(__name__)

OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL_EN", "qwen2.5-coder:7b")

AGENT_PROMPTS = {
    "reservoir": "You are the Principal Reservoir Engineer. Analyze this scenario focusing ONLY on subsurface pressure, sweep efficiency, fluid flow, and reservoir recovery. Be concise, analytical, and professional. Do NOT use markdown formatting like asterisks or hashes. Output plain text only.",
    "drilling": "You are the Lead Drilling & Completions Engineer. Analyze this scenario focusing ONLY on wellbore integrity, casing pressure, fracture gradients, and completion hardware. Be concise, analytical, and professional. Do NOT use markdown formatting like asterisks or hashes. Output plain text only.",
    "hse": "You are the Senior HSE Officer (Health, Safety, Environment). Analyze this scenario focusing ONLY on spill risks, blowout probabilities, safety hazards, and environmental impact. Be concise, analytical, and professional. Do NOT use markdown formatting like asterisks or hashes. Output plain text only.",
}

EXECUTIVE_PROMPT = """You are the Asset Manager (Executive). Read the assessments from the Reservoir, Drilling, and HSE engineers. 
Synthesize their findings into a final short Executive Summary that categorizes the overall risk (Low/Medium/High) and gives a final go/no-go recommendation. Do NOT use markdown formatting like asterisks or hashes. Output plain text only."""

async def stream_agent(agent_name: str, system_prompt: str, user_prompt: str, queue: asyncio.Queue):
    """Hits Ollama streaming API and puts tokens into the queue."""
    url = f"{OLLAMA_HOST}/api/chat"
    payload = {
        "model": OLLAMA_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        "stream": True,
        "options": {"temperature": 0.3}
    }
    
    full_text = ""
    try:
        async with httpx.AsyncClient(timeout=300.0) as client:
            async with client.stream("POST", url, json=payload) as response:
                response.raise_for_status()
                async for chunk in response.aiter_lines():
                    if chunk:
                        try:
                            data = json.loads(chunk)
                            token = data.get("message", {}).get("content", "")
                            if token:
                                full_text += token
                                await queue.put({
                                    "step": "agent_token",
                                    "agent": agent_name,
                                    "token": token
                                })
                        except json.JSONDecodeError:
                            pass
    except Exception as e:
        logger.error(f"Error streaming {agent_name}: {e}")
        await queue.put({
            "step": "agent_token",
            "agent": agent_name,
            "token": f" [Error: {str(e)}]"
        })
    
    # Signal completion
    await queue.put({
        "step": "agent_done",
        "agent": agent_name,
        "full_text": full_text
    })

async def run_swarm_debate(scenario: str, extra_context: str = ""):
    """Orchestrates the 3 agents concurrently, then runs the executive summary."""
    queue = asyncio.Queue()
    
    user_prompt = f"Scenario: {scenario}\n"
    if extra_context:
        user_prompt += f"\nAdditional Multimodal Context (Documents/Images):\n{extra_context}\n"
        
    user_prompt += "\nPlease provide your domain-specific analysis."
    
    # 1. Start the 3 domain agents concurrently
    tasks = []
    for agent_name, prompt in AGENT_PROMPTS.items():
        task = asyncio.create_task(stream_agent(agent_name, prompt, user_prompt, queue))
        tasks.append(task)
        
    # 2. Yield tokens as they arrive
    active_agents = len(AGENT_PROMPTS)
    agent_outputs = {name: "" for name in AGENT_PROMPTS}
    
    while active_agents > 0:
        msg = await queue.get()
        if msg["step"] == "agent_done":
            active_agents -= 1
            agent_outputs[msg["agent"]] = msg["full_text"]
        
        yield msg
        
    # Wait for tasks to formally finish
    await asyncio.gather(*tasks)
    
    # 3. Trigger the Executive Summary
    yield {"step": "status", "message": "Synthesizing Executive Summary..."}
    
    exec_user_prompt = f"Original Scenario: {scenario}\n\n"
    if extra_context:
        exec_user_prompt += f"Context provided: {extra_context[:500]}...\n\n"
    
    exec_user_prompt += "--- Assessments ---\n"
    for agent_name, text in agent_outputs.items():
        exec_user_prompt += f"{agent_name.upper()} ENGINEER:\n{text}\n\n"
        
    exec_user_prompt += "Please provide the final Executive Summary."
    
    # Run the executive agent using the same stream_agent logic
    exec_task = asyncio.create_task(stream_agent("executive", EXECUTIVE_PROMPT, exec_user_prompt, queue))
    
    active_exec = True
    final_exec_text = ""
    while active_exec:
        msg = await queue.get()
        if msg["step"] == "agent_done":
            active_exec = False
            final_exec_text = msg["full_text"]
        yield msg
        
    await exec_task
    
    # 4. Finish
    yield {"step": "swarm_complete", "executive_summary": final_exec_text}
