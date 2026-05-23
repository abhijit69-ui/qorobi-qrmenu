import cloudinary
import cloudinary.uploader
from fastapi import UploadFile, HTTPException, status
from app.core.config import settings

# Configure Cloudinary once at import time
cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
    secure=True,
)

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_FILE_SIZE_MB = 5
MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024


async def upload_menu_image(
    file: UploadFile,
    branch_id: str,
) -> str:
    """
    Uploads a menu item image to Cloudinary.
    Returns the secure URL string to store in menu_items.image_url
    """
    # Validate content type
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type not allowed. Accepted: jpeg, png, webp",
        )

    # Read and validate size
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File too large. Maximum size is {MAX_FILE_SIZE_MB}MB",
        )

    try:
        result = cloudinary.uploader.upload(
            contents,
            folder=f"servora/branches/{branch_id}/menu",
            # Auto-optimize: convert to webp, resize to max 800px width
            transformation=[
                {"width": 800, "crop": "limit"},
                {"quality": "auto"},
                {"fetch_format": "auto"},
            ],
            resource_type="image",
        )
        return result["secure_url"]

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Image upload failed: {str(e)}",
        )


async def upload_branch_logo(
    file: UploadFile,
    branch_id: str,
) -> str:
    """
    Uploads a branch logo to Cloudinary.
    Logos are square-cropped and smaller than menu images.
    """
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File type not allowed. Accepted: jpeg, png, webp",
        )

    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File too large. Maximum size is {MAX_FILE_SIZE_MB}MB",
        )

    try:
        result = cloudinary.uploader.upload(
            contents,
            folder=f"servora/branches/{branch_id}/logo",
            transformation=[
                {"width": 400, "height": 400, "crop": "fill", "gravity": "auto"},
                {"quality": "auto"},
                {"fetch_format": "auto"},
            ],
            resource_type="image",
        )
        return result["secure_url"]

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Logo upload failed: {str(e)}",
        )