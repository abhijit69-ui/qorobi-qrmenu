# LAUNCH.md — Pre-Launch Fixes Status

> **Last updated:** 2026-05-28 22:00 IST  
> **Status:** Code for all 18 fixes is written. Tests need to be run to confirm M1-M6 don't break anything.

---

## Current State

All 18 pre-launch fixes have been **coded and saved to disk**. The first 12 (Critical + High) were verified with `uv run pytest test/ -x -q` — all 165 tests passed. The last 6 (Medium) were coded but the test run was interrupted before completion.

### ⚠️ IMMEDIATE NEXT STEP

```bash
cd backend
uv run pytest test/ -x -q
```

If tests pass → all 18 fixes are done. If any fail → fix the failing test (likely a minor import or schema issue in M1-M6).

---

## Completed Fixes (Verified ✅)

### 🔴 Critical (C1–C6) — All passing

| # | Fix | Files Modified |
|---|-----|---------------|
| C1 | **Enforce item_limit in create_item** (Starter=75) | `services/menu_service.py` — added `item_limit` param, COUNT query before insert. `endpoints/menu.py` — `_get_business_for_branch()` helper resolves plan, passes `feats.item_limit` |
| C2 | **Enforce language_limit on menu item create/update** | `services/menu_service.py` — `_check_language_limit()` helper, `language_limit` param on create/update. `endpoints/menu.py` — passes `feats.language_limit` |
| C3 | **Gate ordering by has_ordering plan flag** | `services/order_service.py` — after branch check, resolves Business and checks `features_for(business).has_ordering`, returns 402 if false |
| C4 | **API rate limiting on public endpoints** | `core/rate_limit.py` — new Redis sliding-window rate limiter (fail-open). `endpoints/public.py` — applied to menu (120/min), scan (30/min), item-view (300/min), orders (20/min) |
| C5 | **Input sanitization on user-generated content** | `core/sanitize.py` — HTML tag + control char stripper. Applied via `@field_validator` in `schemas/menu.py`, `schemas/branch.py`, `schemas/business.py`, `schemas/order.py` |
| C6 | **Error tracking with Sentry** | `main.py` — `sentry_sdk.init()` when `SENTRY_DSN` is set. `core/config.py` — `SENTRY_DSN: str = ""`. `pyproject.toml` — `sentry-sdk[fastapi]>=2.0.0` added |

### 🟠 High (H1–H6) — All passing

| # | Fix | Files Modified |
|---|-----|---------------|
| H1 | **Gate ordering_enabled toggle by plan** | `endpoints/branches.py` — `update_branch` checks `features_for(business).has_ordering` before allowing `ordering_enabled=True`, returns 402 |
| H2 | **Security headers middleware** | `main.py` — middleware adds X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, HSTS (prod only) |
| H3 | **Pagination on cashier order list** | `services/cashier_service.py` — `list_orders()` accepts `limit`/`offset`, filters active in SQL. `endpoints/orders.py` — exposes `limit` (1-200, default 50) and `offset` query params |
| H4 | **Cancel Paddle subscription on account deletion** | `endpoints/auth.py` — before DB delete, calls `POST /subscriptions/{id}/cancel` with `effective_from: immediately` (best-effort) |
| H5 | **Gate public menu for canceled/paused subscriptions** | `endpoints/public.py` — `get_public_menu` resolves Business, returns 404 if status is canceled/paused/incomplete |
| H6 | **Paddle webhook replay tolerance → 5 minutes** | `services/billing_service.py` — `REPLAY_TOLERANCE_SECONDS = 300`. `test/services/test_billing_service.py` — updated 3 tests (old_ts=400s, future_ts=400s, widened=600s) |

---

## Written But Unverified (M1–M6) — Need test run ⚠️

| # | Fix | Files Created/Modified | Notes |
|---|-----|----------------------|-------|
| M1 | **Transactional email service** | `services/email_service.py` (NEW), `endpoints/public.py`, `services/billing_service.py`, `schemas/order.py`, `core/config.py` | Uses Resend (free: 3000/mo). `send_order_confirmation()` called as background task in `customer_place_order`. `send_trial_ending_warning()` called in `handle_subscription_trialing`. Added `customer_email` optional field to `PlaceOrderRequest`. Config: `RESEND_API_KEY`, `EMAIL_FROM` |
| M2 | **Terms of Service & Privacy Policy pages** | `frontend/src/app/terms/page.tsx` (NEW), `frontend/src/app/privacy/page.tsx` (NEW), `frontend/src/middleware.ts` | Static pages. Added `/terms` and `/privacy` to `isPublicRoute` matcher |
| M3 | **Internal admin dashboard** | `backend/app/api/v1/endpoints/admin.py` (NEW), `backend/app/api/v1/router.py`, `backend/app/core/config.py` | `GET /admin/stats` (platform metrics), `GET /admin/businesses` (paginated list). Gated by `ADMIN_EMAILS` env var (comma-separated). Config: `ADMIN_EMAILS: str = ""` |
| M4 | **Upgrade CTAs for Pro-only features** | `frontend/src/components/settings/upgrade-cta.tsx` (NEW), `frontend/src/components/settings/pro-features-section.tsx` (NEW), `frontend/src/app/(dashboard)/settings/page.tsx` | Shows locked White-label, Custom Domain, RBAC with "Upgrade" buttons. Uses existing `useFeature` hook. Only renders when features are locked |
| M5 | **Fix _next_order_number performance** | `backend/app/services/order_service.py` | Replaced `len(result.scalars().all())` with `select(func.count()).select_from(Order).where(...)` — O(1) instead of O(n) |
| M6 | **Restrict CORS on webhook endpoint** | `backend/app/main.py` | Security headers middleware strips `Access-Control-Allow-*` headers for `/api/v1/webhooks/` paths |

---

## New Dependencies Added

| Package | Version | Purpose | Tier |
|---------|---------|---------|------|
| `sentry-sdk[fastapi]` | >=2.0.0 | Error tracking | Free (50K errors/mo) |
| `resend` | >=2.0.0 | Transactional email | Free (3000 emails/mo) |

---

## New Environment Variables

Add these to your `.env`:

```env
# Error tracking (sentry.io → New Project → FastAPI)
SENTRY_DSN=

# Email (resend.com → API Keys)
RESEND_API_KEY=
EMAIL_FROM=noreply@yourdomain.com

# Admin access (comma-separated emails)
ADMIN_EMAILS=your@email.com
```

---

## New Files Created

```
backend/app/core/rate_limit.py          — Redis sliding-window rate limiter
backend/app/core/sanitize.py            — HTML/control-char stripper
backend/app/services/email_service.py   — Resend email service
backend/app/api/v1/endpoints/admin.py   — Internal admin endpoints
frontend/src/app/terms/page.tsx         — Terms of Service page
frontend/src/app/privacy/page.tsx       — Privacy Policy page
frontend/src/components/settings/upgrade-cta.tsx          — Reusable upgrade CTA
frontend/src/components/settings/pro-features-section.tsx — Pro features locked section
```

---

## What's NOT Implemented (Post-Launch / Future)

These are features advertised on the Pro plan but intentionally deferred:

- **White-label branding** — remove Qorobi branding from public menu (Pro)
- **Custom domains** — CNAME mapping for public menu URLs (Pro)
- **RBAC / Team access** — invite staff with role-based permissions (Pro)

The upgrade CTAs (M4) communicate "Coming Soon" to Pro users. Backend plan flags (`has_white_label`, `has_custom_domain`, `has_rbac`) exist and are gated — the actual feature code is what's missing.

---

## Architecture Decisions

1. **Rate limiting** — Custom Redis-based (not slowapi) to avoid new dependency. Fail-open: if Redis is down, requests pass through.
2. **Sanitization** — stdlib `re` only, no bleach/lxml. Strips HTML tags and control chars at the Pydantic schema layer.
3. **Email** — Resend over SendGrid/SES because: free tier is generous, no credit card required, simple API, good deliverability.
4. **Admin** — Email-gated (not role-based) for simplicity. No separate admin frontend — use the API directly or build later.
5. **Sentry** — Free tier (50K errors/month). `traces_sample_rate=0.1` to stay within limits.
6. **Webhook CORS** — Stripped in middleware rather than separate CORS config, since FastAPI's CORSMiddleware doesn't support per-path exclusion.
