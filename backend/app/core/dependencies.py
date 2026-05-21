from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import AsyncSessionLocal
from app.core.security import verify_clerk_token

http_bearer = HTTPBearer()


async def get_db() -> AsyncSession:
    """Yields a DB session per request, always closes after."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def get_current_user_id(
    credentials: HTTPAuthorizationCredentials = Depends(http_bearer),
) -> str:
    """
    Extracts and verifies the Clerk JWT from the Authorization header.
    Returns the Clerk user ID (sub claim).
    Use this in any protected endpoint.
    """
    payload = await verify_clerk_token(credentials.credentials)
    return payload["sub"]  # this is the Clerk user ID e.g. "user_2abc..."