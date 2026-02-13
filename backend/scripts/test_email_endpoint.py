import requests
import sys

# Configuration - Defaults
BASE_URL = "http://localhost:8000"
DEFAULT_EMAIL = "admin@muj.manipal.edu"
DEFAULT_PASSWORD = "Admin@123"

def test_email_workflow():
    print("--- Test Email Endpoint Workflow ---")
    
    # 1. Login
    email = input(f"Enter Admin Email [{DEFAULT_EMAIL}]: ").strip() or DEFAULT_EMAIL
    password = input(f"Enter Admin Password [{DEFAULT_PASSWORD}]: ").strip() or DEFAULT_PASSWORD
    
    print(f"\nLogging in as {email}...")
    try:
        login_resp = requests.post(
            f"{BASE_URL}/api/auth/login",
            data={"username": email, "password": password},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        
        if login_resp.status_code != 200:
            print(f"LOGIN FAILED: {login_resp.status_code} - {login_resp.text}")
            return
            
        token_data = login_resp.json()
        access_token = token_data.get("access_token")
        if not access_token:
            print("LOGIN FAILED: No access token returned.")
            return
            
        print("Login Successful! Token received.")
        
    except requests.exceptions.ConnectionError:
        print(f"CONNECTION ERROR: Could not connect to {BASE_URL}. Is the backend running?")
        return
    except Exception as e:
         print(f"ERROR: {e}")
         return

    # 2. Send Test Email
    target_email = input("\nEnter recipient email for test: ").strip()
    if not target_email:
        print("Recipient email required.")
        return
        
    print(f"\nSending test email to {target_email}...")
    try:
        headers = {"Authorization": f"Bearer {access_token}"}
        # Note: endpoint expects 'to_email' as query param
        resp = requests.post(f"{BASE_URL}/api/admin/test-email", params={"to_email": target_email}, headers=headers)
        
        if resp.status_code == 200:
            print("\n✅ SUCCESS: Backend reported email sent successfully.")
            print(f"Response: {resp.json()}")
        else:
            print(f"\n❌ FAILURE: Backend returned error.")
            print(f"Status: {resp.status_code}")
            print(f"Detail: {resp.text}")
            
    except Exception as e:
        print(f"ERROR calling test-email: {e}")

if __name__ == "__main__":
    try:
        import requests
    except ImportError:
        print("This script requires the 'requests' library.")
        print("Please install it: pip install requests")
        sys.exit(1)
        
    test_email_workflow()
