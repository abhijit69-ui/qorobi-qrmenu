import httpx
from jose import jwt, JWTError
from fastapi import HTTPException, status
from app.core.config import settings

# Simple in-memory cache — good enough for MVP
_jwks_cache: dict | None = None


async def _get_jwks() -> dict:
    global _jwks_cache
    if _jwks_cache is not None:
        return _jwks_cache

    async with httpx.AsyncClient() as client:
        response = await client.get(settings.CLERK_JWKS_URL)
        response.raise_for_status()
        _jwks_cache = response.json()

    return _jwks_cache


async def verify_clerk_token(token: str) -> dict:
    """
    Decodes and verifies a Clerk-issued JWT.
    Returns the payload dict (contains 'sub' = Clerk user ID).
    Raises 401 if invalid.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        jwks = await _get_jwks()

        # Peek at header to get the key ID (kid)
        unverified_header = jwt.get_unverified_header(token)

        # Find the matching public key from JWKS
        rsa_key = {}
        for key in jwks.get("keys", []):
            if key["kid"] == unverified_header.get("kid"):
                rsa_key = {
                    "kty": key["kty"],
                    "kid": key["kid"],
                    "use": key["use"],
                    "n": key["n"],
                    "e": key["e"],
                }
                break

        if not rsa_key:
            # kid not found — JWKS may be stale, bust the cache and retry once
            global _jwks_cache
            _jwks_cache = None
            jwks = await _get_jwks()
            for key in jwks.get("keys", []):
                if key["kid"] == unverified_header.get("kid"):
                    rsa_key = {
                        "kty": key["kty"],
                        "kid": key["kid"],
                        "use": key["use"],
                        "n": key["n"],
                        "e": key["e"],
                    }
                    break

        if not rsa_key:
            raise credentials_exception

        payload = jwt.decode(
            token,
            rsa_key,
            algorithms=["RS256"],
            options={"verify_aud": False},  # Clerk doesn't set aud by default
        )

        clerk_user_id: str = payload.get("sub")
        if not clerk_user_id:
            raise credentials_exception

        return payload

    except JWTError:
        raise credentials_exception