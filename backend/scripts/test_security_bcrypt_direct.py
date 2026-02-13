import bcrypt

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except Exception as e:
        print(f"Verify failed: {e}")
        return False

print("Testing direct bcrypt functions...")
pwd = "testpassword"
hashed = hash_password(pwd)
print(f"Hashed: {hashed}")

valid = verify_password(pwd, hashed)
print(f"Valid: {valid}")

wrong = verify_password("wrong", hashed)
print(f"Wrong valid: {wrong}")

# Test against known hash format if possible (simulated database hash)
legacy_hash = "$2b$12$f.EnjFO1bF1Mu9BTizTs0O3i8HWER8cUYYtEFtj1cdMSaLoBN2KA2"
print(f"Testing against known hash: {legacy_hash}")
valid_legacy = verify_password("supersecret", legacy_hash)
print(f"Valid legacy: {valid_legacy}")
