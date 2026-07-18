import chromadb
from chromadb.config import Settings
import os

# Initialize ChromaDB client. 
# We assume it runs locally at CHROMADB_HOST or default to localhost:8000
CHROMA_HOST = os.environ.get("CHROMADB_HOST", "127.0.0.1")
CHROMA_PORT = int(os.environ.get("CHROMADB_PORT", 8000))

try:
    client = chromadb.HttpClient(host=CHROMA_HOST, port=CHROMA_PORT)
    # We use a default embedding function or rely on Chroma's default.
    # bge-small-en-v1.5 should be used by the ingestion script. We just retrieve here.
    collection = client.get_or_create_collection(name="orion_docs")
except Exception as e:
    client = None
    collection = None
    print(f"Warning: Could not connect to ChromaDB: {e}")

def retrieve_scoped_context(question: str, accessible_data: list, n_results: int = 5, return_documents: bool = False, department: str = None, doc_type: str = None, username: str = None, omniscient: bool = False):
    """
    Retrieve documents from ChromaDB, strictly scoped to the accessible_data list (RBAC).
    If omniscient is True, bypass all filters.
    """
    if not collection:
        return "" if not return_documents else []
        
    if not accessible_data and not omniscient:
        # If the role has no accessible data, they get nothing.
        return "" if not return_documents else []

    try:
        # ChromaDB requires a metadata filter.
        filters = []
        if not omniscient:
            if doc_type and doc_type in accessible_data:
                filters.append({"doc_type": doc_type})
            elif doc_type and doc_type not in accessible_data:
                return "" if not return_documents else []
            elif len(accessible_data) == 1:
                filters.append({"doc_type": accessible_data[0]})
            elif len(accessible_data) > 1:
                filters.append({"doc_type": {"$in": accessible_data}})
                
            if department:
                filters.append({"department": department})
                
            if username:
                filters.append({"uploaded_by": username})
            
        where_filter = None
        if len(filters) == 1:
            where_filter = filters[0]
        elif len(filters) > 1:
            where_filter = {"$and": filters}

        kwargs = {"n_results": n_results}
        
        from backend.services.embedding_service import embed_batch
        query_embeddings = embed_batch([question])
        kwargs["query_embeddings"] = query_embeddings

        if where_filter:
            kwargs["where"] = where_filter
            
        results = collection.query(**kwargs)
        
        documents = results.get('documents', [[]])[0]
        metadatas = results.get('metadatas', [[]])[0]
        
        if return_documents:
            # Reconstruct list of dicts for semantic search endpoint
            out = []
            for doc, meta in zip(documents, metadatas):
                out.append({"text": doc, "metadata": meta})
            return out
            
        # Add metadata context to strings
        formatted_docs = []
        for doc, meta in zip(documents, metadatas):
            doc_meta = f"[Source: {meta.get('doc_type', 'unknown')}, Well: {meta.get('well_id', 'unknown')}]"
            formatted_docs.append(f"{doc_meta}\n{doc}")
            
        return "\n\n".join(formatted_docs)
    except Exception as e:
        print(f"Error querying ChromaDB: {e}")
        return "" if not return_documents else []
