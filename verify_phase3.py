import os
import json
import time
from fastapi.testclient import TestClient
from backend.main import app
from backend.auth.jwt_handler import create_token
from backend.db.session import get_session
from backend.db.models import Document
from backend.services.ekv_service import upload_document
from backend.routers.vault import suggest_filing

client = TestClient(app)

def print_separator(title):
    print(f"\n============================================================")
    print(f"{title}")
    print(f"============================================================")

def step_1_chromadb_search():
    print_separator("1. ChromaDB Semantic Search on a Drone Finding")
    token = create_token("res_eng", "reservoir_engineer", False)
    response = client.get(
        "/api/v1/vault/search?query=corrosion",
        headers={"Authorization": f"Bearer {token}"}
    )
    print(json.dumps(response.json(), indent=2))

def step_2_vault_upload_suggest():
    print_separator("2. POST /vault/upload (Suggestion only, not written)")
    token = create_token("res_eng", "reservoir_engineer", False)
    
    # We create a dummy file
    with open("test_upload.txt", "w", encoding="utf-8") as f:
        f.write("Pump failure due to excessive vibration.")
    
    with open("test_upload.txt", "rb") as f:
        files = {'file': ('test_upload.txt', f, 'text/plain')}
        response = client.post(
            "/api/v1/vault/upload",
            files=files,
            headers={"Authorization": f"Bearer {token}"}
        )
    
    print("API Response:")
    print(json.dumps(response.json(), indent=2))
    
    # Check DB
    session = get_session()
    docs = session.query(Document).filter(Document.source_path == "test_upload.txt").all()
    print("\nQuerying `documents` table for 'test_upload.txt':")
    if not docs:
        print("0 rows found (Document was NOT written to DB yet).")
    else:
        for d in docs:
            print(f"doc_id: {d.doc_id}, status: {d.status}")
    session.close()

def step_3_version_increment():
    print_separator("3. Version Increment Verification")
    
    # Clean up previous tests
    session = get_session()
    
    # Ensure well exists for Foreign Key constraint
    from backend.db.models import Well
    if not session.query(Well).filter_by(well_id="15/9-F-4").first():
        session.add(Well(well_id="15/9-F-4", field_name="Volve", well_type="Production"))
        session.commit()
        
    session.query(Document).filter(Document.doc_type == "test_increment_doc").delete()
    session.commit()
    
    print("Initial state (no rows):")
    docs = session.query(Document).filter(Document.doc_type == "test_increment_doc").all()
    print(f"{len(docs)} rows found.")
    
    print("\nUploading first time...")
    with open("dummy.txt", "w") as f: f.write("test")
    upload_document("Operations", "Test Project", "15/9-F-4", "test_increment_doc", "Operations/15/9-F-4", "dummy.txt", "test_user")
    
    doc1 = session.query(Document).filter(Document.doc_type == "test_increment_doc").order_by(Document.version.desc()).first()
    print(f"Row after first upload: doc_id={doc1.doc_id}, version={doc1.version}")
    
    print("\nUploading EXACT SAME project+well_id+doc_type again...")
    upload_document("Operations", "Test Project", "15/9-F-4", "test_increment_doc", "Operations/15/9-F-4", "dummy.txt", "test_user")
    
    doc2 = session.query(Document).filter(Document.doc_type == "test_increment_doc").order_by(Document.version.desc()).first()
    print(f"Row after second upload: doc_id={doc2.doc_id}, version={doc2.version}")
    session.close()

def step_4_rbac_scoped_search():
    print_separator("4. RBAC-Scoped Vault Search Across 3 Roles")
    
    roles = {
        "Reservoir Engineer": create_token("res_eng", "reservoir_engineer", False),
        "HSE Officer": create_token("hse_off", "hse_officer", False),
        "Executive / Asset Manager": create_token("exec", "asset_manager", False)
    }
    
    query = "report"
    print(f"Querying: /vault/search?query={query}\n")
    
    for role_name, token in roles.items():
        print(f"--- Results for: {role_name} ---")
        response = client.get(
            f"/api/v1/vault/search?query={query}",
            headers={"Authorization": f"Bearer {token}"}
        )
        data = response.json().get("results", [])
        if data:
            for item in data:
                print(f"  - Found: {item['metadata'].get('doc_id')} (Type: {item['metadata'].get('doc_type')})")
        else:
            print("  - 0 results found.")
        print()

def step_5_restricted_category():
    print_separator("5. Restricted Category Unreachability")
    
    print("Seeding a restricted 'financial_summaries' document into ChromaDB...")
    from ingestion.embed_and_store import embed_and_index
    embed_and_index(
        doc_id="secret-financial-doc-1",
        text="Q3 budget overrun for Volve field operations.",
        metadata={
            "doc_id": "secret-financial-doc-1",
            "department": "Finance",
            "project": "Volve",
            "well_id": "15/9-F-4",
            "doc_type": "financial_summaries",
            "folder_path": "Finance/Volve",
            "chunk_index": 0
        }
    )
    
    query = "Q3 budget overrun"
    
    print(f"\nSearching for '{query}' as Reservoir Engineer (Non-Executive):")
    token_res = create_token("res_eng", "reservoir_engineer", False)
    resp1 = client.get(f"/api/v1/vault/search?query={query}", headers={"Authorization": f"Bearer {token_res}"})
    data1 = resp1.json().get("results", [])
    print(f"Results found: {len(data1)}")
    
    print(f"\nSearching for '{query}' as Asset Manager (Executive):")
    token_exec = create_token("exec", "asset_manager", False)
    resp2 = client.get(f"/api/v1/vault/search?query={query}", headers={"Authorization": f"Bearer {token_exec}"})
    data2 = resp2.json().get("results", [])
    print(f"Results found: {len(data2)}")
    if data2:
        print(f"Matched document: {data2[0]['metadata'].get('doc_id')}")

if __name__ == "__main__":
    step_3_version_increment()
    step_4_rbac_scoped_search()
    step_5_restricted_category()
