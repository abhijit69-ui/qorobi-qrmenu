'use client';

import { useFeature } from '@/hooks/use-feature';
import { UpgradeCTA } from './upgrade-cta';
import { Section } from './section';
import { Star } from 'lucide-react';

export function ProFeaturesSection() {
  const hasWhiteLabel = useFeature('has_white_label');

  if (hasWhiteLabel) return null;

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
      </div>
    </Section>
  );
}
