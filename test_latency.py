import requests
import time
import json

def get_token():
    response = requests.post('http://localhost:8080/api/v1/login', json={'username': 'reservoir_engineer_user', 'password': 'reservoir_engineer_user_pass'})
    return response.json()['access_token']

token = get_token()

def ask(question, well_id=None):
    start = time.time()
    resp = requests.post(
        'http://localhost:8080/api/v1/ask', 
        json={'question': question, 'well_id': well_id}, 
        headers={'Authorization': f'Bearer {token}'}
    )
    end = time.time()
    return end - start, resp.json()

print("--- Testing Fabricated Well ID ---")
lat, data = ask('What is the production rate of Volvi Field?', 'Volvi Field')
print(f"Status 200, JSON: {json.dumps(data, indent=2)}")

print("\n--- Testing Latency ---")
# Warm up English (Llama3)
print("Warming up English model...")
ask('Hello in English')

print("Measuring Warm English Latency...")
en_lat, _ = ask('What is the production rate of 15/9-F-1 C?', '15/9-F-1 C')
print(f"Warm English Latency: {en_lat:.2f}s")

# Cold Swap to Arabic (Aya 8B)
print("Measuring Cold-Swap to Arabic Latency...")
ar_lat, _ = ask('مرحبا باللغة العربية')
print(f"Cold-Swap to Arabic Latency: {ar_lat:.2f}s")

# Warm up Arabic (Aya 8B)
print("Measuring Warm Arabic Latency...")
ar_warm_lat, _ = ask('ما هو معدل إنتاج بئر 15/9-F-1 C؟', '15/9-F-1 C')
print(f"Warm Arabic Latency: {ar_warm_lat:.2f}s")
