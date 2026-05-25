from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import AsyncSessionLocal
from app.core.security import verify_clerk_token
from app.models.owner import Owner
from app.services.owner_service import get_or_create_owner

http_bearer = HTTPBearer()


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def get_current_owner(
    credentials: HTTPAuthorizationCredentials = Depends(http_bearer),
    db: AsyncSession = Depends(get_db),
) -> Owner:
    """
    Main auth dependency. Use this in every protected endpoint.
    1. Verifies the Clerk JWT
    2. Extracts clerk_user_id, email, name from the token
    3. Gets or creates the Owner row in our DB
    Returns the Owner ORM object ready to use.
    """
    payload = await verify_clerk_token(credentials.credentials)

    clerk_user_id: str | None = payload.get("sub")

    if not clerk_user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
        )

    # Clerk puts email in different places depending on JWT template.
    # Check all known locations and fall back to None — never empty string.
    raw_email: str | None = (
        payload.get("email")                          # custom JWT template claim
        or payload.get("primary_email_address")       # some Clerk versions
        or (payload.get("email_addresses") or [None])[0]  # array form
        or None
    )
    # Treat blank string the same as missing
    email: str | None = raw_email.strip() if raw_email and raw_email.strip() else None

    if not email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email not found in token. Ensure your Clerk JWT template includes the email claim.",
        )

    full_name: str | None = payload.get("name") or None

    owner, _ = await get_or_create_owner(
        db=db,
        clerk_user_id=clerk_user_id,
        email=email,
        full_name=full_name,
    )
    return owner