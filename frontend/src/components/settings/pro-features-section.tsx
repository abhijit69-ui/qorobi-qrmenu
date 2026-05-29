'use client';

import { useFeature } from '@/hooks/use-feature';
import { UpgradeCTA } from './upgrade-cta';
import { Section } from './section';
import { Star } from 'lucide-react';

export function ProFeaturesSection() {
  const hasWhiteLabel = useFeature('has_white_label');
  const hasCustomDomain = useFeature('has_custom_domain');
  const hasRbac = useFeature('has_rbac');

  // Only show if at least one Pro feature is locked
  if (hasWhiteLabel && hasCustomDomain && hasRbac) return null;

  return (
    <Section id="pro-features" icon={Star} title="Pro Features" description="Unlock advanced features by upgrading your plan.">
      <div className="space-y-3">
        {!hasWhiteLabel && (
          <UpgradeCTA
            feature="White-label Branding"
            requiredPlan="Pro"
            description="Remove Qorobi branding from your public menu and QR codes."
          />
        )}
        {!hasCustomDomain && (
          <UpgradeCTA
            feature="Custom Domain"
            requiredPlan="Pro"
            description="Serve your menu from your own domain (e.g. menu.yourrestaurant.com)."
          />
        )}
        {!hasRbac && (
          <UpgradeCTA
            feature="Team Access (RBAC)"
            requiredPlan="Pro"
            description="Invite staff members with role-based permissions."
          />
        )}
      </div>
    </Section>
  );
}
