import uuid
from fastapi import APIRouter, Depends, UploadFile, File
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_owner, get_db, require_active_subscription
from app.core.plans import features_for
from app.models.owner import Owner
from app.schemas.branch import BranchCreate, BranchUpdate, BranchResponse
from app.services import business_service, branch_service

from app.services.qr_service import generate_qr_png, generate_qr_svg
from app.services.storage_service import upload_branch_logo

router = APIRouter()


@router.get("", response_model=list[BranchResponse])
async def list_branches(
    business_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """List all branches for a business. Ownership verified."""
    await business_service.get_business_by_id(db, business_id, current_owner.id)
    return await branch_service.get_branches_by_business(db, business_id)


@router.post("", response_model=BranchResponse, status_code=201)
async def create_branch(
    payload: BranchCreate,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a branch under a business.
    Checks ownership + branch limit before creating.
    """
    business = await business_service.get_business_by_id(
        db, payload.business_id, current_owner.id
    )
    require_active_subscription(business)
    await business_service.check_branch_limit(db, business)
    return await branch_service.create_branch(db, payload)


@router.get("/{branch_id}", response_model=BranchResponse)
async def get_branch(
    branch_id: uuid.UUID,
    business_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    await business_service.get_business_by_id(db, business_id, current_owner.id)
    return await branch_service.get_branch_by_id(db, branch_id, business_id)


@router.patch("/{branch_id}", response_model=BranchResponse)
async def update_branch(
    branch_id: uuid.UUID,
    business_id: uuid.UUID,
    payload: BranchUpdate,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    business = await business_service.get_business_by_id(db, business_id, current_owner.id)
    branch = await branch_service.get_branch_by_id(db, branch_id, business_id)

    from fastapi import HTTPException

    # H1: Gate ordering_enabled by has_ordering plan flag
    if payload.ordering_enabled is True:
        if not features_for(business).has_ordering:
            raise HTTPException(
                status_code=402,
                detail="Ordering requires a Growth or Pro plan.",
            )

    # H2: Gate whatsapp_config by has_whatsapp_ordering plan flag
    if payload.whatsapp_config is not None and payload.whatsapp_config.enabled:
        if not features_for(business).has_whatsapp_ordering:
            raise HTTPException(
                status_code=402,
                detail="WhatsApp ordering requires an active subscription plan.",
            )
        if not payload.whatsapp_config.phone_number:
            raise HTTPException(
                status_code=422,
                detail="phone_number is required when WhatsApp ordering is enabled.",
            )

    return await branch_service.update_branch(db, branch, payload)


@router.patch("/{branch_id}/slug", response_model=BranchResponse)
async def update_branch_slug(
    branch_id: uuid.UUID,
    business_id: uuid.UUID,
    new_slug: str,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Update slug — only allowed before first QR download."""
    await business_service.get_business_by_id(db, business_id, current_owner.id)
    branch = await branch_service.get_branch_by_id(db, branch_id, business_id)
    return await branch_service.update_slug(db, branch, new_slug)


@router.post("/{branch_id}/lock-slug", response_model=BranchResponse)
async def lock_branch_slug(
    branch_id: uuid.UUID,
    business_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """
    Called automatically when owner downloads QR.
    Locks the slug permanently.
    """
    await business_service.get_business_by_id(db, business_id, current_owner.id)
    branch = await branch_service.get_branch_by_id(db, branch_id, business_id)
    return await branch_service.lock_slug(db, branch)

@router.get("/{branch_id}/qr/png")
async def download_qr_png(
    branch_id: uuid.UUID,
    business_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """
    Download QR code as PNG.
    Locks the slug automatically on first download.
    """
    await business_service.get_business_by_id(db, business_id, current_owner.id)
    branch = await branch_service.get_branch_by_id(db, branch_id, business_id)

    # Lock slug on first QR download
    if not branch.slug_locked:
        await branch_service.lock_slug(db, branch)

    png_bytes = generate_qr_png(branch)
    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={
            "Content-Disposition": f"attachment; filename=qr-{branch.slug}.png"
        },
    )


@router.get("/{branch_id}/qr/svg")
async def download_qr_svg(
    branch_id: uuid.UUID,
    business_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """
    Download QR code as SVG — best for print.
    Locks the slug automatically on first download.
    """
    await business_service.get_business_by_id(db, business_id, current_owner.id)
    branch = await branch_service.get_branch_by_id(db, branch_id, business_id)

    if not branch.slug_locked:
        await branch_service.lock_slug(db, branch)

    svg_content = generate_qr_svg(branch)
    return Response(
        content=svg_content,
        media_type="image/svg+xml",
        headers={
            "Content-Disposition": f"attachment; filename=qr-{branch.slug}.svg"
        },
    )


@router.post("/{branch_id}/logo", response_model=BranchResponse)
async def upload_logo(
    branch_id: uuid.UUID,
    business_id: uuid.UUID,
    file: UploadFile = File(...),
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Upload or replace the branch logo."""
    await business_service.get_business_by_id(db, business_id, current_owner.id)
    branch = await branch_service.get_branch_by_id(db, branch_id, business_id)

    logo_url = await upload_branch_logo(file, str(branch_id))
    branch.logo_url = logo_url
    await db.commit()
    await db.refresh(branch)
    return branch