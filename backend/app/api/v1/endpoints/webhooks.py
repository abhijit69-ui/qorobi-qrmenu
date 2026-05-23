from fastapi import APIRouter, Request, HTTPException, status
from app.core.config import settings
import stripe

router = APIRouter()

stripe.api_key = settings.STRIPE_SECRET_KEY


@router.post("/stripe")
async def stripe_webhook(request: Request):
    """
    Stripe sends events here for subscription lifecycle.
    Signature verified using STRIPE_WEBHOOK_SECRET.
    """
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature")

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
        )
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid payload")
    except stripe.error.SignatureVerificationError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid signature")

    # Handle subscription events
    if event["type"] == "customer.subscription.created":
        pass  # TODO: set subscription_status = active

    elif event["type"] == "customer.subscription.deleted":
        pass  # TODO: set subscription_status = canceled

    elif event["type"] == "invoice.payment_failed":
        pass  # TODO: set subscription_status = past_due

    return {"received": True}