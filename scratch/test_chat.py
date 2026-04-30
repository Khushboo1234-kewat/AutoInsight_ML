import requests
import json

url = "http://localhost:8000/api/chat/query"
payload = {
    "message": "Hello",
    "context": {}
}

try:
    response = requests.post(url, json=payload)
    print(f"Status: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")
