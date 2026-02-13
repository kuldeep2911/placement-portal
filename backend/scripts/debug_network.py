import socket
import sys
import errno
import time

TARGET_HOST = "smtp.gmail.com"
TARGET_PORT = 587

def print_separator():
    print("-" * 50)

def test_dns_resolution(host):
    print(f"Testing DNS resolution for {host}...")
    try:
        ais = socket.getaddrinfo(host, 0, 0, 0, 0)
        print(f"✅ Success. IPs found:")
        for result in ais:
            print(f"   - {result[-1][0]}")
        return True
    except socket.gaierror as e:
        print(f"❌ DNS Resolution Failed: {e}")
        return False
    except Exception as e:
        print(f"❌ Unexpected Error: {e}")
        return False

def test_tcp_connection(host, port, timeout=5):
    print(f"Testing TCP connection to {host}:{port} (timeout={timeout}s)...")
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(timeout)
    
    start_time = time.time()
    try:
        s.connect((host, port))
        duration = time.time() - start_time
        print(f"✅ Connected successfully in {duration:.2f}s")
        s.close()
        return True
    except socket.timeout:
        print(f"❌ Connection Timed Out after {timeout}s")
        return False
    except socket.error as e:
        print(f"❌ Connection Failed: {e}")
        if e.errno == errno.ECONNREFUSED:
            print("   (Connection Refused)")
        return False
    except Exception as e:
        print(f"❌ Unexpected Error: {e}")
        return False
    finally:
        s.close()

def main():
    print_separator()
    print("NETWORK DIAGNOSTIC TOOL")
    print_separator()
    
    # 1. Check Google DNS (8.8.8.8) to verify basic outbound
    print("\nPhase 1: Basic Internet Connectivity (Google DNS 8.8.8.8:53)")
    if not test_tcp_connection("8.8.8.8", 53, timeout=3):
        print("⚠️  WARNING: Cannot reach Google DNS IP. Container might be offline.")
    
    # 2. Check DNS Resolution for SMTP host
    print(f"\nPhase 2: DNS Resolution for {TARGET_HOST}")
    dns_success = test_dns_resolution(TARGET_HOST)
    
    # 3. Check TCP Connection to SMTP host
    print(f"\nPhase 3: TCP Connection to {TARGET_HOST}:{TARGET_PORT}")
    tcp_success = test_tcp_connection(TARGET_HOST, TARGET_PORT)
    
    print_separator()
    print("SUMMARY")
    if dns_success and tcp_success:
        print("✅ Network looks GOOD. Issue might be application-level (SSL/Auth).")
    elif not dns_success:
        print("❌ DNS FAILURE. Container cannot resolve hostname.")
        print("   SUGGESTION: Try adding 'dns: [8.8.8.8]' to docker-compose.yml")
    elif not tcp_success:
        print("❌ TCP FAILURE. DNS worked but connection blocked/timeout.")
        print("   SUGGESTION: Firewall issue? Corporate network blocking port 587?")
    print_separator()

if __name__ == "__main__":
    main()
