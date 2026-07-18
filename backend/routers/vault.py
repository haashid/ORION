from fastapi import APIRouter, UploadFile, HTTPException, Depends, Form
from typing import Optional
from pydantic import BaseModel
import os
import uuid
from backend.auth.rbac import load_agent_config
from backend.services.retrieval_service import retrieve_scoped_context
from ingestion.ekv_filing import suggest_filing
from backend.services.ekv_service import upload_document
from backend.db.session import get_session
from backend.db.models import Document, VaultFolder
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
async def vault_search(query: str, department: Optional[str] = None, doc_type: Optional[str] = None, current_user: dict = Depends(get_current_user_role)):
    try:
        role = current_user.get("role")
        username = current_user.get("sub")
        config = load_agent_config(role)
        results = retrieve_scoped_context(query, config.get("accessible_data", []), return_documents=True, department=department, doc_type=doc_type, username=username)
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
async def vault_approve(file: UploadFile, data: str = Form(...), current_user: dict = Depends(get_current_user_role)):
    # data is JSON string because we can't easily mix UploadFile and BaseModel in FastAPI without Form
    import json
    try:
        doc_data = json.loads(data)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid data JSON")
        
    username = current_user.get("sub", "unknown")
    
    # Save file permanently to the user's specific document folder
    user_folder = os.path.join(os.getcwd(), "data", "documents", username)
    os.makedirs(user_folder, exist_ok=True)
    source_path = os.path.join(user_folder, file.filename)
    
    with open(source_path, "wb") as f:
        f.write(await file.read())
        
    doc = upload_document(
        department=doc_data.get("department", "unknown"),
        project=doc_data.get("project", "unknown"),
        well_id=doc_data.get("well_id") if doc_data.get("well_id") not in ["unknown", "", None] else None,
        doc_type=doc_data.get("doc_type", "unknown"),
        folder_path=doc_data.get("parent_path", "/"),
        source_path=source_path,
        uploaded_by=username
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

@router.get("/vault/folders")
async def vault_folders(current_user: dict = Depends(get_current_user_role)):
    """
    Returns a folder-tree view of the vault for the caller's role, strictly limited to their own uploads.
    Groups documents by department / project / well_id / doc_type.
    Used by VaultBrowser.tsx for folder navigation.
    """
    from sqlalchemy import func
    role = current_user.get("role")
    username = current_user.get("sub")
    config = load_agent_config(role)
    accessible = config.get("accessible_data", [])

    session = get_session()
    try:
        rows = (
            session.query(
                Document.department,
                Document.project,
                Document.well_id,
                Document.doc_type,
                func.count(Document.doc_id).label("count"),
            )
            .filter(Document.uploaded_by == username)
            .group_by(Document.department, Document.project, Document.well_id, Document.doc_type)
            .all()
        )

        folders = [
            {
                "department": r.department,
                "project": r.project,
                "well_id": r.well_id,
                "doc_type": r.doc_type,
                "count": r.count,
            }
            for r in rows
        ]
        return {"folders": folders, "role": role, "accessible_data": accessible}
    finally:
        session.close()

class FolderCreate(BaseModel):
    folder_name: str
    parent_path: str = "/"
    icon_color: Optional[str] = None

@router.post("/vault/folder")
async def create_vault_folder(folder: FolderCreate, current_user: dict = Depends(get_current_user_role)):
    username = current_user.get("sub", "unknown")
    session = get_session()
    try:
        new_folder = VaultFolder(
            folder_name=folder.folder_name,
            parent_path=folder.parent_path,
            owner=username,
            icon_color=folder.icon_color
        )
        session.add(new_folder)
        session.commit()
        return {"status": "success", "folder_id": new_folder.folder_id}
    except Exception as e:
        session.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        session.close()

@router.get("/vault/files")
async def list_vault_files(parent_path: str = "/", current_user: dict = Depends(get_current_user_role)):
    username = current_user.get("sub", "unknown")
    session = get_session()
    try:
        # Get folders
        folders = session.query(VaultFolder).filter(
            VaultFolder.owner == username,
            VaultFolder.parent_path == parent_path
        ).all()
        
        # Get files 
        files = session.query(Document).filter(
            Document.uploaded_by == username,
            Document.folder_path == parent_path
        ).all()
        
        return {
            "folders": [{"id": f.folder_id, "name": f.folder_name, "color": f.icon_color} for f in folders],
            "files": [{
                "doc_id": f.doc_id, 
                "name": os.path.basename(f.source_path) if f.source_path else f.doc_id,
                "doc_type": f.doc_type,
                "department": f.department,
                "project": f.project,
                "version": f.version
            } for f in files]
        }
    finally:
        session.close()

@router.get("/vault/file/{doc_id}/content")
async def get_file_content(doc_id: str, token: str):
    from backend.auth.jwt_handler import decode_token
    import jwt
    try:
        payload = decode_token(token)
        username = payload.get("sub")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
        
    session = get_session()
    try:
        doc = session.query(Document).filter_by(doc_id=doc_id).first()
        if not doc:
            raise HTTPException(status_code=404, detail="Not found")
            
        if doc.uploaded_by != username:
            raise HTTPException(status_code=403, detail="Forbidden")
            
        if doc.source_path and os.path.exists(doc.source_path):
            from fastapi.responses import FileResponse
            return FileResponse(doc.source_path)
            
        return {"content": "Preview not available."}
    finally:
        session.close()

@router.delete("/vault/file/{doc_id}")
async def delete_file(doc_id: str, current_user: dict = Depends(get_current_user_role)):
    session = get_session()
    try:
        doc = session.query(Document).filter_by(doc_id=doc_id).first()
        if not doc:
            raise HTTPException(status_code=404, detail="Not found")
            
        if doc.uploaded_by != current_user.get("sub"):
            raise HTTPException(status_code=403, detail="Forbidden")
            
        # Delete physical file
        if doc.source_path and os.path.exists(doc.source_path):
            try:
                os.remove(doc.source_path)
            except:
                pass
                
        session.delete(doc)
        session.commit()
        return {"status": "success"}
    finally:
        session.close()
