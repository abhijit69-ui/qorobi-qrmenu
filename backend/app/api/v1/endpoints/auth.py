import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.core.dependencies import get_current_owner, get_db
from app.models.owner import Owner
from app.schemas.owner import OwnerResponse

router = APIRouter()


@router.post("/me", response_model=OwnerResponse)
async def sync_owner(current_owner: Owner = Depends(get_current_owner)):
    """
    Called by the frontend immediately after Clerk login.
    Creates the owner row in our DB if it doesn't exist yet.
    Returns the owner profile.
    Frontend should call this once on every session start.
    """
    return current_owner


@router.delete("/me", status_code=204)
async def delete_account(
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """
    Permanently deletes the owner's account.
    1. Deletes the Owner row — DB cascade removes businesses, branches, menus, analytics.
    2. Deletes the user from Clerk so they cannot log back in.
    Order matters: delete from our DB first so a Clerk failure doesn't leave
    a ghost user who can re-authenticate and recreate their data.
    """
    clerk_user_id = current_owner.clerk_user_id

    # 1. Delete from our DB (cascade handles everything downstream)
    await db.delete(current_owner)
    await db.commit()

    # 2. Delete from Clerk
    async with httpx.AsyncClient() as client:
        resp = await client.delete(
            f"https://api.clerk.com/v1/users/{clerk_user_id}",
            headers={"Authorization": f"Bearer {settings.CLERK_SECRET_KEY}"},
        )
    if resp.status_code not in (200, 204):
        # DB is already cleaned up — log but don't fail the request.
        # The user is effectively gone from our system; Clerk cleanup is best-effort.
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Account deleted from our system but Clerk user removal failed. Contact support.",
        )