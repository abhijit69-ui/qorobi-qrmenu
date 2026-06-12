import { useCurrentBusiness } from '@/hooks/use-businesses';
import { SUBSCRIPTION_PLANS } from '@/lib/constants';

type PlanKey = keyof typeof SUBSCRIPTION_PLANS;

/**
 * Plan feature flags — mirrors backend app/core/plans.py::PLAN_FEATURES.
 * Frontend is for UI rendering only; backend is the authority.
 */
const PLAN_FEATURES: Record<PlanKey, {
  has_whatsapp_ordering: boolean;
  has_ordering: boolean;
  has_kitchen_dashboard: boolean;
  has_advanced_analytics: boolean;
  has_white_label: boolean;
  has_custom_domain: boolean;
  has_rbac: boolean;
}> = {
  starter: {
    has_whatsapp_ordering: true,
    has_ordering: false,
    has_kitchen_dashboard: false,
    has_advanced_analytics: false,
    has_white_label: false,
    has_custom_domain: false,
    has_rbac: false,
  },
  growth: {
    has_whatsapp_ordering: true,
    has_ordering: true,
    has_kitchen_dashboard: true,
    has_advanced_analytics: true,
    has_white_label: false,
    has_custom_domain: false,
    has_rbac: false,
  },
  pro: {
    has_whatsapp_ordering: true,
    has_ordering: true,
    has_kitchen_dashboard: true,
    has_advanced_analytics: true,
    has_white_label: true,
    has_custom_domain: true,
    has_rbac: true,
  },
};

type FeatureFlag = keyof typeof PLAN_FEATURES.starter;

/**
 * Check if the current business's plan includes a feature.
 * Returns false if no business or no plan is set.
 */
export function useFeature(flag: FeatureFlag): boolean {
  const business = useCurrentBusiness();
  const plan = business?.subscription_plan as PlanKey | null;
  if (!plan || !(plan in PLAN_FEATURES)) return false;
  return PLAN_FEATURES[plan][flag];
}

/**
 * Get the current plan key, or null if no active plan.
 */
export function useCurrentPlan(): PlanKey | null {
  const business = useCurrentBusiness();
  const plan = business?.subscription_plan as PlanKey | null;
  if (!plan || !(plan in SUBSCRIPTION_PLANS)) return null;
  return plan;
}
