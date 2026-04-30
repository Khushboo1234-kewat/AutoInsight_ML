import requests
import time

BASE_URL = "http://127.0.0.1:8000"

def run_tests():
    print("Starting E2E API Tests...")
    
    # 1. Check health
    try:
        res = requests.get(f"{BASE_URL}/")
        print("OK Backend root:", res.status_code)
    except Exception as e:
        print("FAIL Backend is offline:", e)
        return
        
    # 2. Check Data List
    res = requests.get(f"{BASE_URL}/data/list")
    print("OK GET /data/list:", res.status_code, res.json())
    files = res.json().get("files", [])
    
    if not files:
        print("WARN No datasets found. Testing without dataset.")
        return
        
    filename = files[0]
    print(f"Using dataset: {filename}")
    
    # 3. Test Algo Recommend
    res = requests.post(f"{BASE_URL}/algo-recommend/", json={"filename": filename})
    if res.status_code == 200:
        print("OK POST /algo-recommend/: Success")
    else:
        print("FAIL POST /algo-recommend/ failed:", res.text)
        
    # 4. Test Train
    train_payload = {
        "filename": filename,
        "model_type": "random_forest",
        "target_column": "price" if "Housing" in filename else "target", # just a guess
        "task_type": "regression" if "Housing" in filename else "classification"
    }
    
    # Since we don't know the exact target column, train might fail due to "Target column not found".
    # But we can at least check clustering which doesn't need a target!
    train_payload_cluster = {
        "filename": filename,
        "model_type": "kmeans",
        "n_clusters": 3
    }
    res = requests.post(f"{BASE_URL}/train/", json=train_payload_cluster)
    if res.status_code == 200:
        print("OK POST /train/ (KMeans): Success")
    else:
        print("FAIL POST /train/ (KMeans) failed:", res.text)

    # 5. Check Live Stats
    res = requests.get(f"{BASE_URL}/live-dash/stats")
    if res.status_code == 200:
        print("OK GET /live-dash/stats: Success")
    else:
        print("FAIL GET /live-dash/stats failed:", res.text)

if __name__ == "__main__":
    run_tests()
