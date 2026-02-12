import socket

def resolve_hostname(hostname):
    print(f"Resolving {hostname}...")
    try:
        # Get all info (IPv4 and IPv6)
        infos = socket.getaddrinfo(hostname, 8000, proto=socket.IPPROTO_TCP)
        for family, type, proto, canonname, sockaddr in infos:
            print(f"  Family: {family} (2=IPv4, 23=IPv6), Address: {sockaddr}")
    except Exception as e:
        print(f"  ERROR: {e}")

resolve_hostname("localhost")
resolve_hostname("127.0.0.1")
