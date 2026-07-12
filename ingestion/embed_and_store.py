import os
import glob
import uuid
from pathlib import Path

import chromadb
from sentence_transformers import SentenceTransformer
from backend.db.session import get_session
from backend.db.models import Document, Well

# Paths
DATA_DIR = Path("/app/data") if os.path.exists("/app/data") else Path(__file__).parent.parent / "data"
PROCESSED_DIR = DATA_DIR / "processed"
CHROMA_HOST = os.environ.get("CHROMADB_HOST", "127.0.0.1")
CHROMA_PORT = int(os.environ.get("CHROMADB_PORT", 8000))

# We use SentenceTransformer for embeddings
model = SentenceTransformer('BAAI/bge-small-en-v1.5')

def get_chroma_collection():
    client = chromadb.HttpClient(host=CHROMA_HOST, port=CHROMA_PORT)
    return client.get_or_create_collection(name="orion_docs")

def embed_and_store():
    """
    Read text chunks from processed dir, embed them, store in ChromaDB,
    and create records in PostgreSQL `documents` table.
    """
    try:
        collection = get_chroma_collection()
    except Exception as e:
        print(f"Could not connect to ChromaDB: {e}")
        return

    session = get_session()
    
    # We will pick a default well if wells exist, otherwise None
    first_well = session.query(Well).first()
    well_id = first_well.well_id if first_well else None
    
    chunk_files = glob.glob(str(PROCESSED_DIR / "*_chunks.txt"))
    for file_path in chunk_files:
        base_name = Path(file_path).stem.replace("_chunks", "")
        
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()
            
        chunks = content.split("\n---CHUNK---\n")
        
        # Meta info
        doc_id = f"doc-{uuid.uuid4().hex[:8]}"
        department = "Reservoir Intelligence Agent" # arbitrary for now
        project = "Volve"
        doc_type = "reservoir_reports"
        folder_path = f"Reservoir Engineering/{project}/{well_id}/{doc_type}"
        
        # Insert into PostgreSQL
        existing = session.query(Document).filter_by(doc_id=doc_id).first()
        if not existing:
            doc = Document(
                doc_id=doc_id,
                department=department,
                project=project,
                well_id=well_id,
                doc_type=doc_type,
                folder_path=folder_path,
                version=1,
                status="approved",
                source_path=file_path,
                uploaded_by="ingestion_script"
            )
            session.add(doc)
            session.commit()
            
        # Embed and insert into ChromaDB
        for i, chunk in enumerate(chunks):
            if not chunk.strip():
                continue
            
            chunk_id = f"{doc_id}-chunk-{i}"
            embedding = model.encode(chunk).tolist()
            
            metadata = {
                "doc_id": doc_id,
                "department": department,
                "project": project,
                "well_id": well_id or "",
                "doc_type": doc_type,
                "folder_path": folder_path,
                "chunk_index": i
            }
            
            collection.add(
                ids=[chunk_id],
                embeddings=[embedding],
                documents=[chunk],
                metadatas=[metadata]
            )
            
        print(f"Stored {len(chunks)} chunks for {base_name} in ChromaDB.")

    session.close()
    
# Called externally by services too (e.g. ekv_service)
def embed_and_index(doc_id, text, metadata):
    try:
        collection = get_chroma_collection()
        embedding = model.encode(text).tolist()
        collection.add(
            ids=[doc_id],
            embeddings=[embedding],
            documents=[text],
            metadatas=[metadata]
        )
    except Exception as e:
        print(f"embed_and_index failed: {e}")

if __name__ == "__main__":
    embed_and_store()
