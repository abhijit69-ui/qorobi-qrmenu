"""Tests for app/core/plans.py — feature catalog and price-ID reverse lookup."""
from __future__ import annotations

import uuid

import pytest

from app.core.config import settings
from app.core.plans import (
    PADDLE_PRICE_MAP,
    PLAN_FEATURES,
    PlanFeatures,
    features_for,
    plan_for_price_id,
)
from app.models.business import (
    BillingCycle,
    Business,
    SubscriptionPlan,
    SubscriptionStatus,
)


def _make_business(plan: SubscriptionPlan | None) -> Business:
    """Detached Business instance — never persisted, just for property access."""
    return Business(
        id=uuid.uuid4(),
        owner_id=uuid.uuid4(),
        name="Test Biz",
        subscription_plan=plan,
        subscription_status=SubscriptionStatus.incomplete,
    )


class TestPlanFeaturesCatalog:
    """The PLAN_FEATURES map is the source of truth — assert its shape stays sane."""

    def test_all_three_plans_defined(self):
        assert set(PLAN_FEATURES.keys()) == {
            SubscriptionPlan.starter,
            SubscriptionPlan.growth,
            SubscriptionPlan.pro,
        }

    def test_starter_limits(self):
        f = PLAN_FEATURES[SubscriptionPlan.starter]
        assert f.branch_limit == 1
        assert f.item_limit == 50
        assert f.language_limit == 3

    def test_starter_has_no_premium_features(self):
        f = PLAN_FEATURES[SubscriptionPlan.starter]
        assert not f.has_ordering
        assert not f.has_kitchen_dashboard
        assert not f.has_advanced_analytics
        assert not f.has_white_label
        assert not f.has_custom_domain
        assert not f.has_rbac

    def test_growth_unlocks_ordering_and_kitchen(self):
        f = PLAN_FEATURES[SubscriptionPlan.growth]
        assert f.branch_limit == 3
        assert f.item_limit is None  # unlimited
        assert f.language_limit == 6
        assert f.has_ordering
        assert f.has_kitchen_dashboard
        assert f.has_advanced_analytics

    def test_growth_excludes_pro_only_features(self):
        f = PLAN_FEATURES[SubscriptionPlan.growth]
        assert not f.has_white_label
        assert not f.has_custom_domain
        assert not f.has_rbac

    def test_pro_has_everything(self):
        f = PLAN_FEATURES[SubscriptionPlan.pro]
        assert f.branch_limit == 10
        assert f.item_limit is None
        assert f.language_limit == 6
        assert f.has_ordering
        assert f.has_kitchen_dashboard
        assert f.has_advanced_analytics
        assert f.has_white_label
        assert f.has_custom_domain
        assert f.has_rbac

    def test_plan_features_is_frozen(self):
        """PlanFeatures must be immutable — mutating production data would
        be a footgun if a future caller called features_for() and edited
        the returned dataclass in place."""
        f = PLAN_FEATURES[SubscriptionPlan.starter]
        with pytest.raises(Exception):  # FrozenInstanceError or AttributeError
            f.branch_limit = 99  # type: ignore[misc]


class TestFeaturesFor:
    """`features_for(business)` resolves the right set, including None-plan zero set."""

    def test_no_plan_returns_zero_features(self):
        biz = _make_business(plan=None)
        f = features_for(biz)
        assert f.branch_limit == 0
        assert f.item_limit == 0
        assert f.language_limit == 0
        assert not f.has_ordering
        assert not f.has_kitchen_dashboard
        assert not f.has_white_label

    def test_returns_correct_features_per_plan(self):
        for plan in SubscriptionPlan:
            biz = _make_business(plan=plan)
            assert features_for(biz) is PLAN_FEATURES[plan]


class TestBranchLimitProperty:
    """`Business.branch_limit` delegates to features_for() — verify the bridge works."""

    def test_no_plan_branch_limit_is_zero(self):
        biz = _make_business(plan=None)
        assert biz.branch_limit == 0

    def test_starter_branch_limit(self):
        assert _make_business(plan=SubscriptionPlan.starter).branch_limit == 1

    def test_growth_branch_limit(self):
        assert _make_business(plan=SubscriptionPlan.growth).branch_limit == 3

    def test_pro_branch_limit(self):
        assert _make_business(plan=SubscriptionPlan.pro).branch_limit == 10


class TestPriceIDReverseLookup:
    """PADDLE_PRICE_MAP and plan_for_price_id() — the webhook's lifeline.

    Webhook handlers receive a price_id and must derive (plan, cycle) from it.
    These tests guard against accidentally breaking the env-driven build.
    """

    def test_all_six_prices_mapped(self):
        assert len(PADDLE_PRICE_MAP) == 6

    def test_starter_monthly_maps_correctly(self):
        result = plan_for_price_id(settings.PADDLE_PRICE_STARTER_MONTHLY)
        assert result == (SubscriptionPlan.starter, BillingCycle.monthly)

    def test_starter_annual_maps_correctly(self):
        assert plan_for_price_id(settings.PADDLE_PRICE_STARTER_ANNUAL) == (
            SubscriptionPlan.starter,
            BillingCycle.annual,
        )

    def test_growth_monthly_maps_correctly(self):
        assert plan_for_price_id(settings.PADDLE_PRICE_GROWTH_MONTHLY) == (
            SubscriptionPlan.growth,
            BillingCycle.monthly,
        )

    def test_growth_annual_maps_correctly(self):
        assert plan_for_price_id(settings.PADDLE_PRICE_GROWTH_ANNUAL) == (
            SubscriptionPlan.growth,
            BillingCycle.annual,
        )

    def test_pro_monthly_maps_correctly(self):
        assert plan_for_price_id(settings.PADDLE_PRICE_PRO_MONTHLY) == (
            SubscriptionPlan.pro,
            BillingCycle.monthly,
        )

    def test_pro_annual_maps_correctly(self):
        assert plan_for_price_id(settings.PADDLE_PRICE_PRO_ANNUAL) == (
            SubscriptionPlan.pro,
            BillingCycle.annual,
        )

    def test_unknown_price_returns_none(self):
        """Webhook handlers must treat unknown price IDs as 'log and skip',
        not as an exception. A merchant might create a price in Paddle that
        we don't currently sell."""
        assert plan_for_price_id("pri_does_not_exist") is None
        assert plan_for_price_id("") is None

    def test_all_plans_have_monthly_and_annual(self):
        """Defensively assert each plan has both billing cycles mapped."""
        cycles_per_plan: dict[SubscriptionPlan, set[BillingCycle]] = {}
        for plan, cycle in PADDLE_PRICE_MAP.values():
            cycles_per_plan.setdefault(plan, set()).add(cycle)

        for plan in SubscriptionPlan:
            assert cycles_per_plan.get(plan) == {BillingCycle.monthly, BillingCycle.annual}, (
                f"Plan {plan} missing a billing cycle"
            )
