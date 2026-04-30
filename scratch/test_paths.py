import requests

urls = [
    "http://localhost:8000/",
    "http://localhost:8000/api/chat/query",
    "http://localhost:8000/chat/query",
    "http://localhost:8000/api/api/chat/query"
]

payload = {"message": "Hello", "context": {}}

for url in urls:
    try:
        if url.endswith("/"):
            response = requests.get(url)
        else:
            response = requests.post(url, json=payload)
        print(f"URL: {url} -> Status: {response.status_code}")
        if response.status_code != 404:
            print(f"   Resp: {response.text[:100]}")
    except Exception as e:
        print(f"URL: {url} -> Error: {e}")
