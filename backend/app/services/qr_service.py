import qrcode
import qrcode.image.svg
from qrcode.image.pure import PyPNGImage
import io
from app.models.branch import Branch


def _get_menu_url(slug: str) -> str:
    """
    The URL the QR code encodes.
    In production this will be https://qorobi.com/m/{slug}
    """
    from app.core.config import settings
    base = settings.FRONTEND_URL
    return f"{base}/m/{slug}"


def generate_qr_png(branch: Branch) -> bytes:
    """
    Generates a QR code as PNG bytes.
    Returns raw bytes ready to send as file download.
    """
    url = _get_menu_url(branch.slug)

    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,  # high error correction
        box_size=10,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)

    img = qr.make_image(fill_color="black", back_color="white")

    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    buffer.seek(0)
    return buffer.getvalue()


def generate_qr_svg(branch: Branch) -> str:
    """
    Generates a QR code as SVG string.
    SVG scales infinitely — better for print.
    """
    url = _get_menu_url(branch.slug)

    factory = qrcode.image.svg.SvgPathImage
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
        image_factory=factory,
    )
    qr.add_data(url)
    qr.make(fit=True)

    img = qr.make_image()
    buffer = io.BytesIO()
    img.save(buffer)
    buffer.seek(0)
    return buffer.getvalue().decode("utf-8")