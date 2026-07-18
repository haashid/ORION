import requests

r1 = requests.post("http://localhost:11434/api/generate", json={"model": "llama3:8b-instruct", "keep_alive": "5m"})
print(r1.status_code)

r2 = requests.post("http://localhost:11434/api/generate", json={"model": "aya:8b", "keep_alive": "5m"})
print(r2.status_code)
