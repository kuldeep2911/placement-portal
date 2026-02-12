import requests
import sys

def check_url(url, description):
    print(f"Checking {description}: {url}")
    try:
        response = requests.get(url, timeout=5)
        print(f"  Status Code: {response.status_code}")
        print(f"  Headers: {response.headers}")
        if 'Access-Control-Allow-Origin' in response.headers:
             print(f"  CORS Allowed Origin: {response.headers['Access-Control-Allow-Origin']}")
        else:
             print("  WARNING: No 'Access-Control-Allow-Origin' header present!")
        return response.status_code
    except requests.exceptions.ConnectionError:
        print(f"  ERROR: Connection failed (Network Error)")
        return None
    except Exception as e:
        print(f"  ERROR: {e}")
        return None

print("--- DIAGNOSTIC START ---")
# Check root
ipv4 = check_url("http://127.0.0.1:8000/api/", "IPv4 Root")
ipv6 = check_url("http://[::1]:8000/api/", "IPv6 Root")
localhost = check_url("http://localhost:8000/api/", "Localhost Root")

# Check protected endpoint (expect 401)
check_url("http://localhost:8000/api/documents/view?path=test", "Documents Endpoint")

print("--- DIAGNOSTIC END ---")
