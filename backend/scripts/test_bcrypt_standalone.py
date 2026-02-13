from passlib.context import CryptContext
import traceback

print("Initializing CryptContext with bcrypt...")
try:
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    print("Success.")
except Exception:
    traceback.print_exc()

print("\nHashing 'test'...")
try:
    hash = pwd_context.hash("test")
    print(f"Hash: {hash}")
except Exception:
    traceback.print_exc()

print("\nVerifying 'test' against hash...")
try:
    valid = pwd_context.verify("test", hash)
    print(f"Valid: {valid}")
except Exception:
    traceback.print_exc()

print("\nVerifying 'wrong' against hash...")
try:
    valid = pwd_context.verify("wrong", hash)
    print(f"Valid: {valid}")
except Exception:
    traceback.print_exc()
