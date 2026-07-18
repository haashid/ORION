from backend.db.session import get_session
from backend.db.models import Document, LessonsLearned
from ingestion.embed_and_store import embed_and_index
import time

def upload_document(department, project, well_id, doc_type, folder_path, source_path, uploaded_by):
    session = get_session()
    
    # Check for existing document to increment version
    existing = session.query(Document).filter_by(
        department=department, 
        project=project, 
        well_id=well_id, 
        doc_type=doc_type
    ).order_by(Document.version.desc()).first()
    
    version = (existing.version + 1) if existing else 1

    doc_id = f"{well_id}-{doc_type}-v{version}"
    
    doc = Document(
        doc_id=doc_id, 
        department=department,
        project=project, 
        well_id=well_id, 
        doc_type=doc_type,
        folder_path=folder_path, 
        version=version, 
        status="draft",
        source_path=source_path, 
        uploaded_by=uploaded_by
    )
    
    session.add(doc)
    session.commit()
    
    # Read the text to embed
    try:
        with open(source_path, "r", encoding="utf-8") as f:
            text = f.read()
    except Exception as e:
        print(f"Could not read source_path {source_path}: {e}")
        text = "Document content unavailable."
        
    metadata = {
        "doc_id": doc.doc_id,
        "department": doc.department,
        "project": doc.project,
        "well_id": doc.well_id,
        "doc_type": doc.doc_type,
        "folder_path": doc.folder_path,
        "uploaded_by": doc.uploaded_by,
        "chunk_index": 0
    }
    
    embed_and_index(doc.doc_id, text, metadata=metadata)
    
    return doc

def write_lessons_learned(role_name, well_id, result):
    if not well_id:
        return
        
    session = get_session()
    doc_id = f"{well_id}-lessons_learned-{int(time.time())}"
    verdict = result.get("verdict") or {}

    doc = Document(
        doc_id=doc_id, 
        department=role_name, 
        project=None, 
        well_id=well_id,
        doc_type="lessons_learned",
        folder_path=f"{role_name}/{well_id}/ai_investigation_reports",
        version=1, 
        status="approved", 
        uploaded_by="orion_system"
    )
    session.add(doc)

    lesson = LessonsLearned(
        doc_id=doc_id, 
        role_name=role_name, 
        well_id=well_id,
        summary=result.get("answer_text", ""), 
        root_cause=verdict.get("explanation", ""),
        recommendation=result.get("answer_text", ""),
        confidence_score=verdict.get("physics_p50")
    )
    session.add(lesson)
    
    metadata = {
        "doc_id": doc.doc_id,
        "department": doc.department,
        "project": doc.project,
        "well_id": doc.well_id,
        "doc_type": doc.doc_type,
        "folder_path": doc.folder_path,
        "uploaded_by": doc.uploaded_by,
        "chunk_index": 0
    }

    try:
        session.commit()
    except Exception as e:
        session.rollback()
        print(f"Failed to commit lessons learned: {e}")
        return
    finally:
        session.close()
    
    try:
        embed_and_index(doc_id, result.get("answer_text", ""), metadata=metadata)
    except Exception as e:
        print(f"Failed to embed lessons learned: {e}")
