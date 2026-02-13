"""
Security utilities
Password hashing, JWT tokens, and activation tokens
"""
import secrets
from datetime import datetime, timedelta
from typing import Optional, Any
from jose import jwt, JWTError
import bcrypt

from app.config import settings


# Password hashing context
# Reverted to bcrypt as requested by user - Using direct bcrypt lib due to passlib compatibility issues with bcrypt 4.x
# pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    """Hash a password using bcrypt."""
    print("DEBUG: Hashing password with Bcrypt...", flush=True)
    # Generate a salt and hash the password
    # salt defaults to 12 rounds in bcrypt.gensalt()
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(pwd_bytes, salt)
    return hashed.decode('utf-8')


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash."""
    print("DEBUG: Verifying password with Bcrypt...", flush=True)
    try:
        # bcrypt.checkpw requires bytes
        pwd_bytes = plain_password.encode('utf-8')
        hash_bytes = hashed_password.encode('utf-8')
        
        result = bcrypt.checkpw(pwd_bytes, hash_bytes)
        print(f"DEBUG: Bcrypt Verification Result: {result}", flush=True)
        return result
    except Exception as e:
        print(f"CRITICAL ERROR: Bcrypt verify failed: {e}", flush=True)
        return False


def create_access_token(
    data: dict,
    expires_delta: Optional[timedelta] = None
) -> str:
    """
    Create a JWT access token.
    
    Args:
        data: Payload to encode (should include 'sub' with user id)
        expires_delta: Optional custom expiration time
    
    Returns:
        Encoded JWT token
    """
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({
        "exp": expire,
        "type": "access"
    })
    
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token(
    data: dict,
    expires_delta: Optional[timedelta] = None
) -> str:
    """
    Create a JWT refresh token.
    
    Args:
        data: Payload to encode
        expires_delta: Optional custom expiration time
    
    Returns:
        Encoded JWT refresh token
    """
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    
    to_encode.update({
        "exp": expire,
        "type": "refresh"
    })
    
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_activation_token() -> tuple[str, datetime]:
    """
    Create a secure activation token.
    
    Returns:
        Tuple of (token, expiration datetime)
    """
    token = secrets.token_urlsafe(32)
    expires = datetime.utcnow() + timedelta(hours=settings.ACTIVATION_TOKEN_EXPIRE_HOURS)
    return token, expires


def create_reset_token() -> tuple[str, datetime]:
    """
    Create a secure password reset token.
    
    Returns:
        Tuple of (token, expiration datetime)
    """
    token = secrets.token_urlsafe(32)
    expires = datetime.utcnow() + timedelta(hours=24)
    return token, expires


def decode_token(token: str) -> Optional[dict]:
    """
    Decode and validate a JWT token.
    
    Args:
        token: JWT token to decode
    
    Returns:
        Decoded payload or None if invalid
    """
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        return payload
    except JWTError:
        return None


def verify_token_type(token: str, expected_type: str) -> Optional[dict]:
    """
    Decode token and verify its type.
    
    Args:
        token: JWT token to decode
        expected_type: Expected token type ('access' or 'refresh')
    
    Returns:
        Decoded payload or None if invalid
    """
    payload = decode_token(token)
    if payload and payload.get("type") == expected_type:
        return payload
    return None
