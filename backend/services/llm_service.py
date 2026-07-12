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
    "en": "llama3:8b-instruct",
    "ar": "aya:8b"
}

def resolve_model(language: str, admin_override: str = None) -> str:
    if admin_override:
        return admin_override
    return DEFAULT_MODEL_BY_LANGUAGE.get(language, DEFAULT_MODEL_BY_LANGUAGE["en"])

def generate_answer(question: str, context: str, response_style: str, language: str, temperature: float, admin_override: str = None):
    model = resolve_model(language, admin_override)
    prompt = SYSTEM_PROMPTS[language].format(response_style=response_style)
    
    try:
        client = ollama.Client(host=os.getenv("OLLAMA_HOST", "http://localhost:11434"))
        response = client.chat(
            model=model, options={"temperature": temperature},
            messages=[{"role": "system", "content": prompt},
                      {"role": "user", "content": f"Context:\n{context}\n\nQuestion:\n{question}"}],
        )
        text = response.get("message", {}).get("content", "")
    except Exception as e:
        logger.error(f"Error calling Ollama API with model {model}: {e}")
        text = ""

    return text, _parse_claim(text), model

def _parse_claim(text: str):
    match = re.search(r"\{[^{}]*\}$", text.strip())
    if not match:
        return None
    try:
        return json.loads(match.group(0))
    except json.JSONDecodeError:
        return None
