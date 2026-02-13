import bcrypt
import traceback

print("Testing bcrypt directly...")
try:
    password = b"supersecret"
    salt = bcrypt.gensalt()
    print(f"Salt: {salt}")
    hashed = bcrypt.hashpw(password, salt)
    print(f"Hashed: {hashed}")
    
    if bcrypt.checkpw(password, hashed):
        print("Verification Successful")
    else:
        print("Verification Failed")
except Exception:
    traceback.print_exc()
