import os
from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash

password_hash = PasswordHash.recommended()
TOKEN_LIFETIME = timedelta(days=7)


def get_auth_secret() -> str:
    secret = os.getenv("ROUTINEOS_AUTH_SECRET", "").strip()
    if secret:
        return secret
    if os.getenv("ROUTINEOS_ENV", "").lower() == "production":
        raise RuntimeError("ROUTINEOS_AUTH_SECRET must be configured in production.")
    return "routineos-local-development-only"


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, stored_hash: str) -> bool:
    return password_hash.verify(password, stored_hash)


def create_access_token(user_id: int) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {"sub": str(user_id), "iat": now, "exp": now + TOKEN_LIFETIME},
        get_auth_secret(),
        algorithm="HS256",
    )
