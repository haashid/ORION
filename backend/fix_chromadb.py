import os
import glob
import uuid
import chromadb
from pathlib import Path
from backend.db.models import User, Document, VaultFolder, Base
from backend.db.session import SessionLocal

CHROMA_HOST = os.environ.get("CHROMADB_HOST", "chromadb")
CHROMA_PORT = int(os.environ.get("CHROMADB_PORT", 8000))

def run_fix():
    print("Fixing ChromaDB data leakage...")
    
    # 1. Connect to Chroma and delete collection
    client = chromadb.HttpClient(host=CHROMA_HOST, port=CHROMA_PORT)
    try:
        client.delete_collection(name="orion_docs")
        print("Deleted old orion_docs collection.")
    except Exception as e:
        print(f"Could not delete collection (might not exist): {e}")

    collection = client.get_or_create_collection(name="orion_docs")

    # 2. Get users to map docs to
    session = SessionLocal()
    hse_user = session.query(User).filter_by(username="hse_officer_user").first()
    geo_user = session.query(User).filter_by(username="exploration_geologist_user").first()
    res_user = session.query(User).filter_by(username="reservoir_engineer_user").first()
    
    hse_username = hse_user.username if hse_user else "unknown"
    geo_username = geo_user.username if geo_user else "unknown"
    res_username = res_user.username if res_user else "unknown"

    # 3. Read processed chunks and ingest them properly
    from sentence_transformers import SentenceTransformer
    model = SentenceTransformer("BAAI/bge-small-en-v1.5")
    
    PROCESSED_DIR = Path("/app/data/processed")
    chunk_files = glob.glob(str(PROCESSED_DIR / "*_chunks.txt"))
    
    for file_path in chunk_files:
        base_name = Path(file_path).stem.replace("_chunks", "")
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()
        chunks = content.split("\n---CHUNK---\n")
        
        # Determine correct user and role based on filename
        uploaded_by = res_username
        doc_type = "reservoir_reports"
        department = "Reservoir Intelligence Agent"
        
        if "hse" in base_name.lower():
            uploaded_by = hse_username
            doc_type = "hse_reports"
            department = "HSE Intelligence Agent"
        elif "geology" in base_name.lower() or "exploration" in base_name.lower():
            uploaded_by = geo_username
            doc_type = "geological_reports"
            department = "Exploration Intelligence Agent"
            
        doc_id = f"doc-{uuid.uuid4().hex[:8]}"
        project = "Volve"
        folder_path = f"{department}/{project}/{doc_type}"
        
        for i, chunk in enumerate(chunks):
            if not chunk.strip():
                continue
            chunk_id = f"{doc_id}-chunk-{i}"
            embedding = model.encode(chunk).tolist()
            metadata = {
                "doc_id": doc_id,
                "department": department,
                "project": project,
                "well_id": "15/9-F-1 C",
                "doc_type": doc_type,
                "folder_path": folder_path,
                "chunk_index": i,
                "uploaded_by": uploaded_by
            }
            collection.add(
                ids=[chunk_id],
                embeddings=[embedding],
                documents=[chunk],
                metadatas=[metadata]
            )
        print(f"Stored {len(chunks)} chunks for {base_name} mapped to {uploaded_by}")
        
    print("Done fixing ChromaDB.")

if __name__ == "__main__":
    run_fix()
