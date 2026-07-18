import ollama
import re
import json
import logging
import os
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

SYSTEM_PROMPTS = {
    "en": """You are a {response_style} upstream engineering assistant. Answer the
user's question using ONLY the provided context. You have ZERO knowledge outside of the provided context. If the requested information (like a well's production rate or specific data) is not present in the context, you MUST explicitly state that the information is missing from the database. Do NOT use generic or 'publicly available data'. Do NOT invent numbers. If your answer involves
a quantitative estimate (decline rate, production rate, pressure, equipment
failure probability, etc.), you MUST end your response with a JSON block
in this exact format:

{{"claim_type": "<decline_rate|production_rate|failure_probability|other>",
 "value": <number>, "unit": "<unit>", "well_id": "<well_id>"}}

Do NOT invent a well_id. You must only use the well_id explicitly provided in the context or question. If unknown, omit the JSON block.
If no quantitative claim is being made, omit the JSON block.""",
    "ar": """أنت مساعد هندسي {response_style} في عمليات النفط والغاز في المرحلة الأولية.
أجب عن سؤال المستخدم باستخدام السياق المتوفر فقط. ليس لديك أي معرفة خارج السياق المقدم. إذا لم تكن المعلومات المطلوبة موجودة في السياق، يجب أن تذكر صراحة أن المعلومات مفقودة من قاعدة البيانات. لا تستخدم "البيانات المتاحة للجمهور" أو تخترع أرقامًا. إذا تضمنت إجابتك تقديرًا
كميًا (معدل التراجع، معدل الإنتاج، الضغط، احتمال فشل المعدات، إلخ)، يجب أن
تنهي إجابتك بكتلة JSON بالتنسيق التالي بالضبط (بالأرقام والحروف اللاتينية):

{{"claim_type": "<decline_rate|production_rate|failure_probability|other>",
 "value": <number>, "unit": "<unit>", "well_id": "<well_id>"}}

لا تخترع well_id. يجب عليك فقط استخدام well_id المقدم صراحة في السياق أو السؤال. إذا لم يكن معروفًا، فتجاهل كتلة JSON.
إذا لم يتضمن ردك أي تقدير كمي، تجاهل كتلة JSON."""
}

DEFAULT_MODEL_BY_LANGUAGE = {
    "en": os.getenv("OLLAMA_MODEL_EN", "qwen2.5-coder:7b"),
    "ar": os.getenv("OLLAMA_MODEL_AR", "aya:8b")
}

import requests

def resolve_model(language: str, admin_override: str = None) -> str:
    if admin_override:
        return admin_override
    return DEFAULT_MODEL_BY_LANGUAGE.get(language, DEFAULT_MODEL_BY_LANGUAGE["en"])

def generate_answer(question: str, context: str, response_style: str, language: str, temperature: float, admin_override: str = None, chat_history: list = None):
    prompt = SYSTEM_PROMPTS[language].format(response_style=response_style)
    
    messages = [{"role": "system", "content": prompt}]
    if chat_history:
        for turn in chat_history:
            if turn.get("q"):
                messages.append({"role": "user", "content": turn["q"]})
            if turn.get("a"):
                messages.append({"role": "assistant", "content": turn["a"]})
    messages.append({"role": "user", "content": f"Context:\n{context}\n\nQuestion:\n{question}"})

    groq_api_key = os.getenv("GROQ_API_KEY")
    timeout = int(os.getenv("GROQ_TIMEOUT", 25))
    
    if groq_api_key:
        model = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
        url = os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1") + "/chat/completions"
        headers = {
            "Authorization": f"Bearer {groq_api_key}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": model,
            "messages": messages,
            "temperature": temperature
        }
        try:
            resp = requests.post(url, headers=headers, json=payload, timeout=timeout)
            resp.raise_for_status()
            data = resp.json()
            text = data["choices"][0]["message"]["content"]
            cleaned_text, claim = _parse_claim(text)
            return cleaned_text, claim, model
        except Exception as e:
            logger.error(f"Error calling Groq API: {e}. Falling back to local Ollama...")
            # Fall through to Ollama

    # Fallback to local Ollama
    model = resolve_model(language, admin_override)
    ollama_timeout = int(os.getenv("OLLAMA_TIMEOUT", 60))
    
    try:
        # We don't use ollama.Client directly as it lacks simple timeout overrides in this version
        # We'll use requests to hit the Ollama API directly for better timeout control
        ollama_url = os.getenv("OLLAMA_HOST", "http://localhost:11434") + "/api/chat"
        payload = {
            "model": model,
            "messages": messages,
            "stream": False,
            "options": {"temperature": temperature}
        }
        resp = requests.post(ollama_url, json=payload, timeout=ollama_timeout)
        resp.raise_for_status()
        text = resp.json().get("message", {}).get("content", "")
        cleaned_text, claim = _parse_claim(text)
    except Exception as e:
        logger.error(f"Error calling Ollama API with model {model}: {e}")
        cleaned_text = f"I'm sorry, my AI backend is currently unavailable. Please try again later. (Error: {e})"
        claim = None

    return cleaned_text, claim, model

def _parse_claim(text: str):
    """
    Finds the JSON block at the end of the text, parses it, and returns the cleaned text and the parsed dict.
    Returns (cleaned_text, parsed_dict).
    """
    match = re.search(r"\{[^{}]*\}$", text.strip())
    if not match:
        return text, None
    try:
        claim_dict = json.loads(match.group(0))
        # Remove the JSON block from the original text
        cleaned_text = text[:match.start()].strip()
        return cleaned_text, claim_dict
    except json.JSONDecodeError:
        return text, None
