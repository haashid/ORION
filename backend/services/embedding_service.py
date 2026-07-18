import os
import logging
from typing import List

log = logging.getLogger(__name__)

_embedding_model = None

def get_embedding_model():
    global _embedding_model
    if _embedding_model is None:
        from sentence_transformers import SentenceTransformer
        model_name = os.getenv("EMBEDDING_MODEL", "BAAI/bge-small-en-v1.5")
        log.info(f"Loading embedding model {model_name} on CPU...")
        _embedding_model = SentenceTransformer(model_name, device="cpu")
    return _embedding_model

def embed_text(text: str) -> List[float]:
    """Generate embedding for a single text string."""
    model = get_embedding_model()
    # Ensure it's a list of floats
    return model.encode(text).tolist()

def embed_batch(texts: List[str]) -> List[List[float]]:
    """Generate embeddings for a batch of text strings."""
    model = get_embedding_model()
    return model.encode(texts).tolist()
