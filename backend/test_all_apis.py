import requests
import json
import os

BASE_URL = "http://127.0.0.1:8000/api"

def run_tests():
    print("--- Comprehensive API Tests ---")
    
    # 1. Health
    try:
        res = requests.get("http://127.0.0.1:8000/")
        print("OK  [ROOT] /", res.status_code)
    except Exception as e:
        print("FAIL Backend is offline:", e)
        return
        
    # 2. Data List
    res = requests.get(f"{BASE_URL}/data/list")
    print(f"{'OK' if res.status_code == 200 else 'FAIL'} [DATA] GET /data/list - Status: {res.status_code}")
    files = res.json().get("files", [])
    if not files:
        print("WARN No datasets found, skipping dataset-dependent tests.")
        return
        
    filename = files[0]
    print(f"--- Using dataset: {filename} ---")
    
    # 3. Data Preview
    res = requests.post(f"{BASE_URL}/data/preview?filename={filename}")
    print(f"{'OK' if res.status_code == 200 else 'FAIL'} [DATA] POST /data/preview - Status: {res.status_code}")
    
    # 4. Algo Recommend
    res = requests.post(f"{BASE_URL}/algo-recommend/", json={"filename": filename})
    print(f"{'OK' if res.status_code == 200 else 'FAIL'} [ALGO] POST /algo-recommend/ - Status: {res.status_code}")
    
    # 5. Quality Check
    res = requests.get(f"{BASE_URL}/quality/check?filename={filename}")
    print(f"{'OK' if res.status_code == 200 else 'FAIL'} [QUALITY] GET /quality/check - Status: {res.status_code}")
    
    # 6. Visualize (EDA)
    res = requests.post(f"{BASE_URL}/visualize/histogram", json={"filename": filename})
    print(f"{'OK' if res.status_code == 200 else 'FAIL'} [VIZ] POST /visualize/histogram - Status: {res.status_code}")
    
    # 7. Train (KMeans)
    train_payload = {"filename": filename, "model_type": "kmeans", "n_clusters": 3}
    res = requests.post(f"{BASE_URL}/train/", json=train_payload)
    print(f"{'OK' if res.status_code == 200 else 'FAIL'} [TRAIN] POST /train/ - Status: {res.status_code}")
    
    model_name = ""
    if res.status_code == 200:
        model_name = res.json().get("model_path")
    
    # 8. History
    res = requests.get(f"{BASE_URL}/history/")
    print(f"{'OK' if res.status_code == 200 else 'FAIL'} [HISTORY] GET /history/ - Status: {res.status_code}")
    
    # 9. Predict Single (if model trained)
    if model_name:
        # Just sending empty features to see if it catches it gracefully or predicts
        res = requests.post(f"{BASE_URL}/predict/", json={"model_filename": model_name, "features": {}})
        # 422 or 500 is ok because we didn't send real features, we just want to ensure it's not 404
        print(f"{'OK' if res.status_code != 404 else 'FAIL'} [PREDICT] POST /predict/ - Status: {res.status_code}")
    
    # 10. Live Dash Stats
    res = requests.get(f"{BASE_URL}/live-dash/stats")
    print(f"{'OK' if res.status_code == 200 else 'FAIL'} [LIVE] GET /live-dash/stats - Status: {res.status_code}")

    # 11. Chat Query
    res = requests.post(f"{BASE_URL}/chat/query", json={"message": "hello"})
    print(f"{'OK' if res.status_code == 200 else 'FAIL'} [CHAT] POST /chat/query - Status: {res.status_code}")
    
    print("--- Test Complete ---")

if __name__ == "__main__":
    run_tests()
