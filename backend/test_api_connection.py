
import requests
import sys

URL = "http://localhost:8000/api/documents/view"

try:
    print(f"Testing URL: {URL}")
    # No auth, expect 401 Not Authenticated
    response = requests.get(URL, params={"path": "test"})
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.text}")
    try:
        print(f"JSON: {response.json()}")
    except:
        pass
    
    if response.status_code == 401:
        print("SUCCESS: Backend is reachable (returned 401 as expected for no auth).")
    else:
        print("WARNING: Unexpected status code.")

except Exception as e:
    print(f"FAILURE: Could not connect to backend: {e}")
