from fastapi import APIRouter, Depends
from app.core.dependencies import get_current_owner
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