import requests
import sys
import os

# Add backend to path so we can import jwt handler
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from backend.auth.jwt_handler import create_token

token = create_token("orion_admin", "admin", True)

res = requests.get(f"http://127.0.0.1:8080/api/v1/vault/files?parent_path=/Volve%20Field%20Project", headers={"Authorization": f"Bearer {token}"})
print("Files:", res.status_code, res.text)

data = res.json()
if not data.get("files"):
    print("No files found!")
else:
    doc_id = data["files"][1]["doc_id"]
    print("Fetching doc:", doc_id)
    content_res = requests.get(f"http://127.0.0.1:8080/api/v1/vault/file/{doc_id}/content?token={token}")
    print("Content:", content_res.status_code)
    print(content_res.text[:200])
