import logging
import io
import pandas as pd
import pdfplumber

log = logging.getLogger(__name__)

MAX_DOCUMENT_CHARS = 3000

def process_query_document(doc_bytes: bytes, filename: str) -> str:
    """
    Parses an uploaded document (PDF or CSV) and extracts text.
    Truncates to MAX_DOCUMENT_CHARS to avoid overflowing the LLM context window.
    """
    log.info(f"Processing query document: {filename} (size: {len(doc_bytes)} bytes)")
    
    ext = filename.lower().split('.')[-1] if '.' in filename else ''
    text = ""
    
    try:
        if ext == 'pdf':
            with pdfplumber.open(io.BytesIO(doc_bytes)) as pdf:
                for page in pdf.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text += page_text + "\n"
        elif ext in ['csv']:
            df = pd.read_csv(io.BytesIO(doc_bytes))
            text = df.to_string()
        else:
            # Fallback for txt or other plaintext formats
            text = doc_bytes.decode('utf-8', errors='ignore')
            
    except Exception as e:
        log.error(f"Error extracting text from {filename}: {e}")
        return f"[Attached Document: {filename}] (Error extracting text)"

    if not text.strip():
        return f"[Attached Document: {filename}] (Document appears empty or text could not be extracted)"
        
    text = text.strip()
    if len(text) > MAX_DOCUMENT_CHARS:
        log.warning(f"Document {filename} truncated from {len(text)} to {MAX_DOCUMENT_CHARS} chars.")
        text = text[:MAX_DOCUMENT_CHARS] + "\n...[TRUNCATED DUE TO LENGTH]"
        
    return f"[Attached Document: {filename}]\n{text}"
