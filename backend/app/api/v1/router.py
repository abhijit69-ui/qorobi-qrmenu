from fastapi import APIRouter
from app.api.v1.endpoints import (
    auth,
    owners,
    businesses,
    branches,
    menu,
    analytics,
    billing,
    orders,
    kitchen,
    public,
    sse,
    webhooks,
    admin,
    push,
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
api_router.include_router(orders.router, tags=["Orders"])
api_router.include_router(kitchen.router, tags=["Kitchen"])
api_router.include_router(admin.router, tags=["Admin"])

# Public — no auth, customer-facing
api_router.include_router(public.router, prefix="/public", tags=["Public"])

# Real-time SSE — no auth at transport level (auth handled per-endpoint)
api_router.include_router(sse.router, tags=["SSE"])

# Paddle webhooks — signature-verified, not JWT auth
api_router.include_router(webhooks.router, prefix="/webhooks", tags=["Webhooks"])

# Web Push notifications
api_router.include_router(push.router, tags=["Push"])