import requests
BASE_URL = "http://localhost:8080"
resp = requests.post(f"{BASE_URL}/api/v1/login", json={"username": "orion_admin", "password": "orion_admin_pass"})
token = resp.json()["access_token"]
resp = requests.get(f"{BASE_URL}/api/v1/admin/agents", headers={"Authorization": f"Bearer {token}"})
print(resp.status_code)
print(resp.json())
