from fastapi import APIRouter, UploadFile, HTTPException, Depends
from typing import Optional
from pydantic import BaseModel
import os
import uuid
from backend.auth.rbac import load_agent_config
from backend.services.retrieval_service import retrieve_scoped_context
from ingestion.ekv_filing import suggest_filing
from backend.services.ekv_service import upload_document
from backend.db.session import get_session
from backend.db.models import Document
from backend.auth.jwt_handler import get_current_user_role

router = APIRouter()

async def _extract_snippet(file: UploadFile) -> str:
    # Read first 2000 bytes for snippet extraction
    content = await file.read(2000)
    await file.seek(0)
    try:
        return content.decode("utf-8")
    except Exception:
        return str(content)

@router.get("/vault/search")
async def vault_search(query: str, current_user: dict = Depends(get_current_user_role)):
    try:
        role = current_user.get("role")
        config = load_agent_config(role)
        results = retrieve_scoped_context(query, config.get("accessible_data", []), return_documents=True)
        return {"results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/vault/upload")
async def vault_upload(file: UploadFile, current_user: dict = Depends(get_current_user_role)):
    text_snippet = await _extract_snippet(file)
    suggestion = suggest_filing(file.filename, text_snippet)
    return {"suggested_filing": suggestion}

class DocumentApproval(BaseModel):
    department: str
    project: str
    well_id: str
    doc_type: str
    folder_path: str
    uploaded_by: str

@router.post("/vault/approve")
async def vault_approve(file: UploadFile, data: str):
    # data is JSON string because we can't easily mix UploadFile and BaseModel in FastAPI without Form
    import json
    try:
        doc_data = json.loads(data)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid data JSON")
        
    # Save file temporarily to disk to pass source_path
    os.makedirs("/tmp/orion_uploads", exist_ok=True)
    source_path = f"/tmp/orion_uploads/{uuid.uuid4()}_{file.filename}"
    
    with open(source_path, "wb") as f:
        f.write(await file.read())
        
    doc = upload_document(
        department=doc_data.get("department", "unknown"),
        project=doc_data.get("project", "unknown"),
        well_id=doc_data.get("well_id", "unknown"),
        doc_type=doc_data.get("doc_type", "unknown"),
        folder_path=doc_data.get("folder_path", "unknown"),
        source_path=source_path,
        uploaded_by=doc_data.get("uploaded_by", "unknown")
    )
    
    return {"status": "success", "doc_id": doc.doc_id, "version": doc.version}

@router.get("/vault/document/{doc_id}")
async def vault_document(doc_id: str):
    session = get_session()
    doc = session.query(Document).filter_by(doc_id=doc_id).first()
    session.close()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    return {
        "doc_id": doc.doc_id,
        "department": doc.department,
        "project": doc.project,
        "well_id": doc.well_id,
        "doc_type": doc.doc_type,
        "folder_path": doc.folder_path,
        "version": doc.version,
        "status": doc.status
    }
