from __future__ import annotations
import base64
import hashlib
from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
import bcrypt
from cryptography.fernet import Fernet, InvalidToken

from app.core.config import settings


def _get_fernet() -> Fernet:
    """Derive a stable Fernet key from ENCRYPTION_KEY (or SECRET_KEY fallback)."""
    raw_secret = (settings.ENCRYPTION_KEY or settings.SECRET_KEY).encode("utf-8")
    derived = base64.urlsafe_b64encode(hashlib.sha256(raw_secret).digest())
    return Fernet(derived)


def encrypt_text(plaintext: str) -> bytes:
    """Encrypt sensitive text (e.g., extracted resume content) using Fernet."""
    return _get_fernet().encrypt(plaintext.encode("utf-8"))


def decrypt_text(payload: bytes) -> str:
    """Decrypt Fernet payload; gracefully decodes legacy unencrypted UTF-8 rows."""
    try:
        return _get_fernet().decrypt(payload).decode("utf-8")
    except (InvalidToken, ValueError):
        return payload.decode("utf-8", errors="replace")


# ── Password helpers ─────────────────────────────────────────
def hash_password(password: str) -> str:
    """Hash a plain-text password using bcrypt."""
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    """Verify a plain-text password against a bcrypt hash."""
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


# ── JWT helpers ──────────────────────────────────────────────
def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_access_token(token: str) -> dict | None:
    """Return the payload dict or None if the token is invalid/expired."""
    try:
        return jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError:
        return None
