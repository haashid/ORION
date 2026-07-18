import os
import requests
import json
import subprocess
import time

def get_token():
    resp = requests.post('http://localhost:8080/api/v1/login', json={'username': 'reservoir_engineer_user', 'password': 'reservoir_engineer_user_pass'})
    return resp.json()['access_token']

def run():
    print("=== (a) /api/v1/investigate SSE stream ===")
    headers = {'Authorization': f'Bearer {get_token()}'}
    r = requests.get('http://localhost:8080/api/v1/investigate', params={'question': 'I estimate the next-month production for well 15/9-F-1 C will be 12000 bbl/day. Is this correct?', 'well_id': '15/9-F-1 C'}, headers=headers, stream=True)
    for line in r.iter_lines():
        if line:
            print(line.decode())

    print("\n=== (b) Query documents and lessons_learned tables ===")
    subprocess.run(['docker', 'exec', '-i', 'orion-postgres', 'psql', '-U', 'orion', '-d', 'orion', '-c', "SELECT doc_id, summary FROM lessons_learned WHERE well_id='15/9-F-1 C' ORDER BY doc_id DESC LIMIT 1;"])

    print("\n=== (c) Search the Vault ===")
    headers = {'Authorization': f'Bearer {get_token()}'}
    r2 = requests.get('http://localhost:8080/api/v1/vault/search', params={'query': 'production decline 15/9-F-1 C'}, headers=headers)
    print(json.dumps(r2.json(), indent=2))

    print("\n=== Generating audio clips via docker exec ===")
    subprocess.run(['docker', 'exec', '-i', 'orion-backend', 'sh', '-c', 'echo "Why is the oil rate declining in well 15/9-F-1 C?" | piper -m /app/backend/voice_models/en_US-lessac-medium.onnx --output_file /tmp/en.wav'])
    subprocess.run(['docker', 'exec', '-i', 'orion-backend', 'sh', '-c', 'echo "لماذا ينخفض معدل إنتاج النفط في البئر؟" | piper -m /app/backend/voice_models/ar_JO-kareem-medium.onnx --output_file /tmp/ar.wav'])
    subprocess.run(['docker', 'cp', 'orion-backend:/tmp/en.wav', 'en.wav'])
    subprocess.run(['docker', 'cp', 'orion-backend:/tmp/ar.wav', 'ar.wav'])

    print("\n=== (d) Voice Copilot English ===")
    headers = {'Authorization': f'Bearer {get_token()}'}
    with open('en.wav', 'rb') as f:
        rv1 = requests.post('http://localhost:8080/api/v1/voice', data={'well_id': '15/9-F-1 C'}, files={'audio': f}, headers=headers)
        print(json.dumps(rv1.json(), indent=2))

    print("\n=== (g) Voice Copilot Language Swap Warning (Demo Mode = 0) ===")
    headers = {'Authorization': f'Bearer {get_token()}'}
    start = time.time()
    with open('ar.wav', 'rb') as f:
        rv2 = requests.post('http://localhost:8080/api/v1/voice', data={'well_id': '15/9-F-1 C'}, files={'audio': f}, headers=headers)
        print(json.dumps(rv2.json(), indent=2))
    print(f"Swap request handled in {time.time()-start:.2f}s")
    
    print("\n=== (e) Voice Copilot Arabic Round Trip ===")
    start2 = time.time()
    with open('ar.wav', 'rb') as f:
        rv3 = requests.post('http://localhost:8080/api/v1/voice', data={'well_id': '15/9-F-1 C'}, files={'audio': f}, headers=headers)
        print(json.dumps(rv3.json(), indent=2))
    print(f"Arabic inference handled in {time.time()-start2:.2f}s")

if __name__ == '__main__':
    run()
