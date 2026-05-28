'use client';

import { Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface UpgradeCTAProps {
  feature: string;
  requiredPlan: 'Growth' | 'Pro';
  description: string;
}

export function UpgradeCTA({ feature, requiredPlan, description }: UpgradeCTAProps) {
  const router = useRouter();
  return (
    <div className="flex items-start gap-3 p-4 rounded-lg border border-dashed border-gray-200 bg-gray-50">
      <Lock className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-medium text-gray-700">{feature}</span>
          <Badge variant="outline" className="text-xs">{requiredPlan}</Badge>
        </div>
        <p className="text-xs text-gray-500">{description}</p>
      </div>
      <Button
        size="sm"
        variant="outline"
        className="shrink-0 text-xs"
        onClick={() => router.push('/billing')}
      >
        Upgrade
      </Button>
    </div>
  );
}
