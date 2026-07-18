import time
import requests
import os
from PIL import Image
import io

BASE_URL = "http://localhost:8080"

def main():
    # 1. Login
    print("Logging in...")
    resp = requests.post(
        f"{BASE_URL}/api/v1/login", 
        json={"username": "orion_admin", "password": "orion_admin_pass"}
    )
    if resp.status_code != 200:
        print(f"Login failed: {resp.text}")
        return
    token = resp.json()["access_token"]
    
    # 2. Generate dummy image
    img = Image.new('RGB', (224, 224), color='red')
    img_byte_arr = io.BytesIO()
    img.save(img_byte_arr, format='PNG')
    img_bytes = img_byte_arr.getvalue()
    
    # 3. Request /ask
    print("Sending /api/v1/ask query with image...")
    start_time = time.time()
    
    headers = {"Authorization": f"Bearer {token}"}
    files = {
        "image": ("dummy.png", img_bytes, "image/png")
    }
    data = {
        "question": "What is in this image?",
        "model_override": "qwen3.6-27b"
    }
    
    resp = requests.post(f"{BASE_URL}/api/v1/ask", headers=headers, data=data, files=files)
    end_time = time.time()
    
    latency = end_time - start_time
    print(f"Response status: {resp.status_code}")
    try:
        print(f"Response body: {resp.json()}")
    except:
        print(f"Response body: {resp.text}")
    print(f"Latency: {latency:.2f} seconds")

if __name__ == "__main__":
    main()
