import requests

def check_cors(url, origin):
    print(f"Checking CORS for {url} with Origin: {origin}")
    headers = {'Origin': origin, 'Access-Control-Request-Method': 'GET'}
    try:
        # Send OPTIONS request to test Preflight
        response = requests.options(url, headers=headers, timeout=5)
        print(f"  Status Code: {response.status_code}")
        print(f"  Headers: {response.headers}")
        
        allow_origin = response.headers.get('access-control-allow-origin')
        print(f"  Access-Control-Allow-Origin: {allow_origin}")
        
        if allow_origin == origin or allow_origin == '*':
            print("  SUCCESS: CORS Configured Correctly")
        else:
            print(f"  FAILURE: Origin not allowed (Got: {allow_origin})")
            
    except Exception as e:
        print(f"  ERROR: {e}")

check_cors("http://localhost:8000/api/documents/view", "http://localhost:3000")
