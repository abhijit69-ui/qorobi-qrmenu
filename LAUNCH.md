# LAUNCH.md — ARCHIVED

> This document tracked the pre-launch milestone plan and go-live checklist. It has been superseded.
>
> **For current infrastructure state and go-live runbook:** see `PADDLE_PRODUCTION.md`.
> **For current feature state and architecture:** see `REPORT.md`.

---

## Infrastructure Status (last known)

| Service | Provider | Status |
|---------|----------|--------|
| Frontend app | Vercel | Deployed |
| Landing page | Vercel | Deployed |
| Backend API | Railway | Deployed (upgrade free trial to paid before charging users) |
| Database | Neon (PostgreSQL) | Connected |
| Redis | Upstash | Connected |
| Image storage | Cloudinary | Connected |
| Auth | Clerk | Connected |
| Billing | Paddle | Sandbox only — KYB / production switch pending (see `PADDLE_PRODUCTION.md`) |
| Email | Resend — not configured, fails silently | Deferred post-revenue |

## What's Fully Implemented

See `REPORT.md §11` for current known gaps. Everything else listed below is shipped:

- Public QR menu — multilingual, ISR, analytics, mobile-first
- Menu builder — full CRUD, drag-and-drop, multilingual (7 languages incl. Chinese)
- Branch management — CRUD, slug locking, QR generation, logo upload
- WhatsApp ordering — all plans (Starter, Growth, Pro)
- In-app ordering — Growth/Pro (cashier flow, kitchen display, SSE live updates)
- Dual ordering mode — Growth/Pro (WhatsApp + in-app simultaneously)
- Analytics — scans, visitors, top items, peak hours, language/referrer breakdown
- Billing — Paddle webhooks, subscription state machine, checkout overlay, plan gating
- Security — rate limiting, input sanitization, Sentry, security headers, CORS, pagination

## Remaining Before First Paying User

1. Buy custom domain — Paddle KYB requires a live URL
2. Upgrade Railway to paid plan — free trial expires
3. Apply for Paddle KYB → sandbox QA → swap to live env vars (see `PADDLE_PRODUCTION.md`)
4. Upgrade Vercel to Pro ($20/mo) when first payment is taken (Hobby ToS)
