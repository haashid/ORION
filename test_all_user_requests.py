import subprocess
import time
import requests
import json
import os

print("=== STARTING UVICORN IN BACKGROUND ===")
backend_proc = subprocess.Popen(["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8080"])
time.sleep(5)  # give it time to start

try:
    print("=== GETTING TOKEN ===")
    token_resp = requests.post("http://localhost:8080/api/v1/login", json={"username": "reservoir_engineer_user", "password": "reservoir_engineer_user_pass"})
    token = token_resp.json()["access_token"]
    
    print("\n\n=== 1. OLLAMA PS SEQUENCE ===")
    print("--- Sending English Request ---")
    requests.post(
        "http://localhost:8080/api/v1/ask",
        json={"question": "What is the production rate of 15/9-F-1 C?"},
        headers={"Authorization": f"Bearer {token}"}
    )
    print("--- ollama ps AFTER English Request ---")
    subprocess.run(["docker", "exec", "orion-ollama", "ollama", "ps"])
    
    print("\n--- Sending Arabic Request ---")
    requests.post(
        "http://localhost:8080/api/v1/ask",
        json={"question": "ما هو معدل إنتاج بئر 15/9-F-1 C؟"},
        headers={"Authorization": f"Bearer {token}"}
    )
    print("--- ollama ps AFTER Arabic Request ---")
    subprocess.run(["docker", "exec", "orion-ollama", "ollama", "ps"])
    
    print("\n\n=== 2. FABRICATED WELL ID (cURL Equivalent) ===")
    print("--- Executing curl sequence ---")
    # Using python requests but formatting it like curl -i
    # The user asked for `curl -i` or `-w "\n%{http_code}\n"`
    # We will just run actual curl!
    curl_cmd = [
        "curl.exe", "-i", "-X", "POST", "http://localhost:8080/api/v1/ask",
        "-H", f"Authorization: Bearer {token}",
        "-H", "Content-Type: application/json",
        "-d", "{\"question\": \"What is the production rate of Volvi Field?\", \"well_id\": \"Volvi Field\"}"
    ]
    subprocess.run(curl_cmd)
    print("\n")
    
    print("\n\n=== 4. PYTEST INTEGRATION TEST SUMMARY ===")
    # Running pytest and showing output
    subprocess.run(["pytest", "-v", "tests/test_llm.py::test_bilingual_routing_english", "tests/test_llm.py::test_bilingual_routing_arabic", "tests/test_endpoints.py"])

finally:
    print("\n\n=== SHUTTING DOWN UVICORN ===")
    backend_proc.terminate()
