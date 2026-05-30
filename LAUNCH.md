# LAUNCH.md — Launch Status & Milestone Plan

> **Last updated:** 2026-05-30  
> **Build status:** ✅ Passing — `tsc --noEmit` clean, 165 backend tests pass

---

## Infrastructure (Current State)

| Service | Provider | Status |
|---------|----------|--------|
| Frontend app | Vercel — `qorobi.vercel.app` | ✅ Deployed |
| Landing page | Vercel — `qorobi-landing.vercel.app` | ✅ Deployed |
| Backend API | Railway — free trial | ✅ Deployed |
| Database | Neon (PostgreSQL) | ✅ Connected |
| Redis | Upstash | ✅ Connected |
| Image storage | Cloudinary | ✅ Connected |
| Auth | Clerk | ✅ Connected |
| Billing | Paddle — **sandbox only** | ⬜ KYB pending |
| Custom domain | Not purchased yet | ⬜ Buy after KYB approval |
| Email | **Not configured** — Resend removed (no longer free) | ⚠️ See note below |

---

## Email Status ⚠️

The `email_service.py` uses Resend and the `resend` package is in `pyproject.toml`. The service **fails silently** when `RESEND_API_KEY` is empty — it never blocks business logic. This means:

- Order confirmation emails → silently skipped
- Trial ending warning emails → silently skipped

**This is acceptable for launch.** No user-facing breakage. Revisit when you have revenue to justify a paid email provider. Options when ready:
- **Resend** — $20/mo for 50K emails (simplest, already integrated)
- **Brevo (Sendinblue)** — free tier: 300 emails/day (enough for early stage, requires code change)
- **AWS SES** — ~$0.10/1000 emails (cheapest at scale, requires code change)

---

## What's Fully Implemented ✅

**Core product:**
- Public QR menu (`/m/[slug]`) — multilingual, ISR, analytics, mobile-first
- Menu builder — full CRUD, drag-and-drop reorder, image uploads, multilingual fields
- Branch management — CRUD, slug locking, QR generation, logo upload
- Analytics — scans, unique visitors, top items, peak hours, language/referrer breakdown, plan-gated tiers

**Billing (Paddle):**
- Webhook handler — signature verify, Redis idempotency, all 10 events handled
- Subscription state machine — all 5 statuses, plan derivation from price IDs
- Checkout overlay — Paddle.js, `customData.business_id` passed
- Plan gating — `require_feature()` backend + `useFeature()` frontend
- Write gates on all create/update/delete endpoints
- Item limit (C1), language limit (C2), ordering gate (C3/H1)
- Post-checkout auth redirect — polls `/me/billing/status` from DB

**Ordering system (Growth/Pro):**
- Customer flow — cart, order placement, tracking page, SSE live status, cancel
- Cashier dashboard — kanban, SSE, sound notifications, order detail modal
- Kitchen display — PIN auth, urgency coloring, SSE
- Abuse prevention — IP rate limit, idempotency key, order expiry cleanup

**Security & infra:**
- Rate limiting on public endpoints (Redis sliding-window, fail-open)
- Input sanitization via Pydantic validators
- Sentry error tracking (set `SENTRY_DSN` to enable)
- Security headers middleware
- Pagination on cashier order list
- Paddle subscription cancel on account deletion
- Public menu 404 for canceled/paused subscriptions
- Webhook replay tolerance 5 min
- CORS restriction on webhook path
- Terms of Service & Privacy Policy pages (`/terms`, `/privacy`)
- Upgrade CTAs for locked Pro features in Settings
- Admin stats endpoint (`/admin/stats`, gated by `ADMIN_EMAILS`)
- PWA — manifest, service worker, push notification infrastructure

---

## Milestone 1 — Paddle KYB

**Goal:** Get approved for Paddle live mode.

**Checklist:**
- [ ] Buy custom domain (e.g. `qorobi.io`) — do this first, Paddle needs a live URL
- [ ] Point domain to Vercel (landing + app) and Railway (API)
- [ ] Verify all legal links on landing page work: Pricing, Terms of Service, Privacy Policy, Refund Policy
- [ ] Apply at `vendors.paddle.com` — submit PAN, bank details, business address, live URL
- [ ] While waiting (~1–2 weeks): run end-to-end QA with a real card in **sandbox**
- [ ] On approval: recreate all 6 products + prices in Paddle live dashboard
- [ ] Swap env vars on Railway + Vercel: `PADDLE_ENVIRONMENT=production`, all 6 `PADDLE_PRICE_*`, `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET`, `PADDLE_CLIENT_TOKEN`
- [ ] Create new webhook destination in Paddle live pointing to `https://yourdomain.com/api/v1/webhooks/paddle`
- [ ] Upgrade Railway from free trial to a paid plan before going live

---

## Milestone 2 — First 3 Free Users (Beta)

**How to offer free access:**

**Recommended: Paddle 100% coupon code**
1. In Paddle sandbox (then live) dashboard → Discounts → Create discount
2. Set: 100% off, usage limit = 3, no expiry
3. Share the code directly with your 3 beta users
4. They go through normal checkout, enter code, pay $0
5. Your webhook fires, they get a real `active` subscription — everything works exactly like a paid user

**Alternative: Manual DB override (no Paddle record)**
```sql
UPDATE businesses
SET subscription_status = 'active',
    subscription_plan = 'starter',
    billing_cycle = 'monthly',
    current_period_end = NOW() + INTERVAL '90 days'
WHERE id = '<business_id>';
```
Simpler but you'll need to manually expire or convert them later. Use this only if Paddle KYB is taking too long and you want to onboard beta users immediately.

---

## Milestone 3 — 4–5 Paying Users

Nothing to build. Once Paddle live is configured:
- Checkout works end-to-end
- Webhooks update subscription state automatically
- Plan gating enforces limits

**Focus:** Distribution. Target restaurant/cafe owners directly.
- WhatsApp groups for local restaurant owners
- Instagram DMs to small cafes (show them their menu as a QR demo)
- Food blogger / local food community outreach

**Before this milestone:** Complete sandbox end-to-end QA — place a real order, go through checkout with a test card, verify webhook fires, verify plan gates work.

---

## Milestone 4 — 12 Paying Users → Upgrade Services

Current free/low-cost tiers handle 12 users comfortably. Upgrade triggers:

| Service | Current | Upgrade When |
|---------|---------|-------------|
| Railway | Free trial | Upgrade to $5–20/mo **before going live** — free trial will expire |
| Neon DB | Free (0.5GB, 10 connections) | Upgrade ($19/mo) when you see connection pool warnings or approach 0.5GB |
| Upstash Redis | Free (10K commands/day) | Upgrade ($10/mo) when rate limiter starts hitting daily limits |
| Cloudinary | Free (25 credits/mo) | Upgrade when image upload errors appear |
| Clerk | Free (10K MAU) | Not a concern until significant scale |
| Sentry | Free (50K errors/mo) | Not a concern at this scale |

---

## Critical Path (Ordered)

1. ✅ Fix deployment (`BufferSource` type error — done)
2. ⬜ Buy domain
3. ⬜ Point domain → Vercel + Railway
4. ⬜ Verify landing legal links are live and correct
5. ⬜ Upgrade Railway to paid plan
6. ⬜ Apply for Paddle KYB
7. ⬜ Sandbox end-to-end QA (while waiting for KYB)
8. ⬜ KYB approved → swap all Paddle env vars to production
9. ⬜ Create 100% coupon → onboard 3 beta users
10. ⬜ Distribute → get paying users

---

## Post-Launch / Future (Not Blocking)

These Pro plan features are advertised with "Coming Soon" upgrade CTAs — backend flags exist, feature code is deferred:

- **White-label branding** — remove Qorobi branding from public menu
- **Custom domains** — CNAME mapping for public menu URLs
- **RBAC / Team access** — invite staff with role-based permissions
- **Transactional email** — order confirmations + trial warnings (needs paid email provider)
- **Real activity feed** — Recent Activity card in dashboard is currently a placeholder
