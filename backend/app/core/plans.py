"""Plan feature catalog — single source of truth for what each tier includes.

This module is the canonical place to ask:

    "What can a Starter / Growth / Pro business actually do?"
    "Which plan does Paddle price ID `pri_xxx` map to?"
    "Does the user's current plan include the ordering system?"

Both backend gates (FastAPI dependencies) and surfaces that need to render
plan-aware UI eventually consume this map. The frontend mirrors the shape
of `PlanFeatures` in `src/lib/constants.ts` for marketing/upgrade-CTA UX,
but the **server is the authority** — never trust frontend feature flags.

Design notes:
- `PlanFeatures` is frozen so it can't be mutated at runtime by mistake.
- Limits expressed as `int | None` use `None` to mean "unlimited" (cleaner
  than sentinel values like 99999).
- A business with `subscription_plan is None` (status=incomplete) gets the
  `_NO_PLAN` zero-features set — no branches, no items, no features. This
  makes gating logic uniform: `if not features_for(biz).has_ordering: 402`
  works whether the user has no subscription, an expired one, or a starter
  tier without ordering.
- `PADDLE_PRICE_MAP` is the reverse lookup webhook handlers use to derive
  `(plan, cycle)` from a Paddle `price_id`. Built once at import time from
  the 6 env-configured price IDs.
"""
from __future__ import annotations

from dataclasses import dataclass

from app.core.config import settings
from app.models.business import BillingCycle, Business, SubscriptionPlan


@dataclass(frozen=True)
class PlanFeatures:
    """Every entitlement a plan grants. Add new flags here as features land."""

    # Resource limits. Use None for "unlimited" — never a sentinel int.
    branch_limit: int
    item_limit: int | None
    language_limit: int

    # Feature flags. Default to False; flip to True per plan in PLAN_FEATURES.
    has_whatsapp_ordering: bool = False
    has_ordering: bool = False
    has_kitchen_dashboard: bool = False
    has_advanced_analytics: bool = False
    has_white_label: bool = False
    has_custom_domain: bool = False
    has_rbac: bool = False


# ─── Per-plan capability matrix ──────────────────────────────────────────────
# Update this when adding a new feature flag or shifting a feature between tiers.
# The frontend `src/lib/constants.ts::SUBSCRIPTION_PLANS` mirrors this shape.
PLAN_FEATURES: dict[SubscriptionPlan, PlanFeatures] = {
    SubscriptionPlan.starter: PlanFeatures(
        branch_limit=1,
        item_limit=75,
        language_limit=3,
        has_whatsapp_ordering=True,
        # No in-app ordering on Starter — drives upgrade CTAs.
    ),
    SubscriptionPlan.growth: PlanFeatures(
        branch_limit=3,
        item_limit=None,
        language_limit=6,
        has_whatsapp_ordering=True,
        has_ordering=True,
        has_kitchen_dashboard=True,
        has_advanced_analytics=True,
    ),
    SubscriptionPlan.pro: PlanFeatures(
        branch_limit=10,
        item_limit=None,
        language_limit=6,
        has_whatsapp_ordering=True,
        has_ordering=True,
        has_kitchen_dashboard=True,
        has_advanced_analytics=True,
        has_white_label=True,
        has_custom_domain=True,
        has_rbac=True,
    ),
}


# Zero-entitlement set for businesses with no active plan (incomplete / canceled).
# Returned by `features_for()` when subscription_plan is None.
_NO_PLAN = PlanFeatures(branch_limit=0, item_limit=0, language_limit=0)


def features_for(business: Business) -> PlanFeatures:
    """Resolve the feature set a business is entitled to right now.

    Returns the zero-set when the business has no plan (incomplete /
    canceled before re-subscribe). Callers can therefore use a single
    code path: check the relevant flag/limit, no None handling needed.
    """
    if business.subscription_plan is None:
        return _NO_PLAN
    return PLAN_FEATURES[business.subscription_plan]


# ─── Paddle price-ID reverse lookup ──────────────────────────────────────────
# Webhook handlers receive a `price_id` and need to know which plan + cycle
# that corresponds to. We build this map once at import time from the env-
# configured IDs so the lookup is O(1) and not coupled to webhook code.
PADDLE_PRICE_MAP: dict[str, tuple[SubscriptionPlan, BillingCycle]] = {
    settings.PADDLE_PRICE_STARTER_MONTHLY: (SubscriptionPlan.starter, BillingCycle.monthly),
    settings.PADDLE_PRICE_STARTER_ANNUAL:  (SubscriptionPlan.starter, BillingCycle.annual),
    settings.PADDLE_PRICE_GROWTH_MONTHLY:  (SubscriptionPlan.growth,  BillingCycle.monthly),
    settings.PADDLE_PRICE_GROWTH_ANNUAL:   (SubscriptionPlan.growth,  BillingCycle.annual),
    settings.PADDLE_PRICE_PRO_MONTHLY:     (SubscriptionPlan.pro,     BillingCycle.monthly),
    settings.PADDLE_PRICE_PRO_ANNUAL:      (SubscriptionPlan.pro,     BillingCycle.annual),
}


def plan_for_price_id(price_id: str) -> tuple[SubscriptionPlan, BillingCycle] | None:
    """Reverse lookup: which plan/cycle does this Paddle price ID represent?

    Returns None for unknown price IDs (e.g., a stale subscription against a
    price we've since retired). Webhook handlers should treat None as "log
    and skip" rather than raising — Paddle may legitimately deliver events
    for prices the merchant created but we don't currently sell.
    """
    return PADDLE_PRICE_MAP.get(price_id)
