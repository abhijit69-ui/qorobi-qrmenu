from fastapi import APIRouter
from app.api.v1.endpoints import (
    auth,
    owners,
    businesses,
    branches,
    menu,
    analytics,
    billing,
    public,
    webhooks,
)

api_router = APIRouter()

# Auth
api_router.include_router(auth.router, prefix="/auth", tags=["Auth"])

# Protected — owner dashboard
api_router.include_router(owners.router, prefix="/owners", tags=["Owners"])
api_router.include_router(businesses.router, prefix="/businesses", tags=["Businesses"])
api_router.include_router(branches.router, prefix="/branches", tags=["Branches"])
api_router.include_router(menu.router, prefix="/menu", tags=["Menu"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
api_router.include_router(billing.router, tags=["Billing"])

# Public — no auth, customer-facing
api_router.include_router(public.router, prefix="/public", tags=["Public"])

# Paddle webhooks — signature-verified, not JWT auth
api_router.include_router(webhooks.router, prefix="/webhooks", tags=["Webhooks"])