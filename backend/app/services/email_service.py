"""Transactional email service using Resend (free tier: 3000 emails/month).

Fails silently when RESEND_API_KEY is not configured — never blocks
business logic. All sends are fire-and-forget via background tasks.

Emails sent:
- Order confirmation to customer (when order is placed)
- Trial ending warning (3 days before trial_ends_at) — triggered by webhook handler
"""
from __future__ import annotations

import logging
from decimal import Decimal

import resend

from app.core.config import settings

logger = logging.getLogger(__name__)


def _client_configured() -> bool:
    if not settings.RESEND_API_KEY:
        return False
    resend.api_key = settings.RESEND_API_KEY
    return True


def send_order_confirmation(
    customer_email: str | None,
    order_number: str,
    short_code: str,
    total_amount: Decimal,
    branch_name: str,
    branch_slug: str,
    items_snapshot: dict,
) -> None:
    """Send order confirmation email. Called as a background task after order placement."""
    if not customer_email or not _client_configured():
        return

    tracking_url = f"{settings.FRONTEND_URL}/m/{branch_slug}/order/{short_code}"
    items_html = "".join(
        f"<tr><td>{i.get('name','')}</td><td>×{i.get('quantity',1)}</td>"
        f"<td>{i.get('price','')}</td></tr>"
        for i in items_snapshot.get("items", [])
    )

    try:
        resend.Emails.send({
            "from": settings.EMAIL_FROM,
            "to": [customer_email],
            "subject": f"Order {order_number} confirmed — {branch_name}",
            "html": f"""
<h2>Your order is confirmed!</h2>
<p>Order: <strong>{order_number}</strong> | Code: <strong>{short_code}</strong></p>
<table border="1" cellpadding="6" cellspacing="0">
  <thead><tr><th>Item</th><th>Qty</th><th>Price</th></tr></thead>
  <tbody>{items_html}</tbody>
</table>
<p><strong>Total: {total_amount}</strong></p>
<p><a href="{tracking_url}">Track your order →</a></p>
""",
        })
    except Exception:
        logger.warning("Order confirmation email failed for order %s", order_number)


def send_trial_ending_warning(
    owner_email: str,
    owner_name: str | None,
    trial_ends_at: str,
    plan_name: str,
) -> None:
    """Send trial ending warning email. Called from billing webhook handler."""
    if not _client_configured():
        return

    billing_url = f"{settings.FRONTEND_URL}/billing"
    name = owner_name or "there"

    try:
        resend.Emails.send({
            "from": settings.EMAIL_FROM,
            "to": [owner_email],
            "subject": f"Your Qorobi {plan_name} trial ends soon",
            "html": f"""
<h2>Hi {name},</h2>
<p>Your <strong>{plan_name}</strong> trial ends on <strong>{trial_ends_at}</strong>.</p>
<p>To keep your menu live and avoid interruption, add a payment method before your trial ends.</p>
<p><a href="{billing_url}">Manage billing →</a></p>
""",
        })
    except Exception:
        logger.warning("Trial warning email failed for %s", owner_email)
