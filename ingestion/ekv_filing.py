from backend.services.llm_service import generate_answer
import json

FILING_PROMPT = """
Given the filename and extracted text snippet below, suggest the correct
Enterprise Knowledge Vault filing location. Respond ONLY with JSON:
{{"department": "...", "project": "...", "well_id": "...", "doc_type": "..."}}

Filename: {filename}
Text snippet: {snippet}
"""

def suggest_filing(filename, text_snippet):
    prompt = FILING_PROMPT.format(filename=filename, snippet=text_snippet[:1000])
    # The TDD says to use the active llama3:8b-instruct model for this internal task.
    # language="en", temperature=0.0, response_style="precise, structured"
    response_text, _, _ = generate_answer(
        question=prompt, context="", response_style="precise, structured",
        language="en", temperature=0.0
    )
    
    # Try to parse the JSON response
    try:
        start_idx = response_text.find('{')
        end_idx = response_text.rfind('}')
        if start_idx != -1 and end_idx != -1:
            json_str = response_text[start_idx:end_idx+1]
            return json.loads(json_str)
        return json.loads(response_text)
    except Exception as e:
        print(f"Error parsing filing suggestion: {e}")
        return {"department": "unknown", "project": "unknown", "well_id": "unknown", "doc_type": "unknown"}
