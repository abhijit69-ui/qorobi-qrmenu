import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { syncOwner } from '@/lib/api/auth';
import { createBusiness, getBusinesses, updateBusiness } from '@/lib/api/businesses';
import { createBranch, CreateBranchPayload } from '@/lib/api/branches';
import { getBillingStatus } from '@/lib/api/billing';
import { useBranchStore } from '@/stores/branch-store';

export function useCreateBusiness() {
  const setCurrentBusinessId = useBranchStore((s) => s.setCurrentBusinessId);

  return useMutation({
    mutationFn: async (name: string) => {
      await syncOwner();
      // If a stub business already exists (created by checkout), update it
      // instead of creating a new one — avoids subscription_status=incomplete
      const existing = await getBusinesses();
      if (existing.length > 0) {
        return updateBusiness(existing[0].id, { name });
      }
      return createBusiness(name);
    },
    onSuccess: (business) => {
      setCurrentBusinessId(business.id);
    },
    onError: () => {
      toast.error('Failed to create business. Please try again.');
    },
  });
}

export function useCreateOnboardingBranch() {
  const setCurrentBranchId = useBranchStore((s) => s.setCurrentBranchId);

  return useMutation({
    mutationFn: (payload: CreateBranchPayload) => createBranch(payload),
    onSuccess: (branch) => {
      setCurrentBranchId(branch.id);
    },
    onError: () => {
      toast.error('Failed to create branch. Please try again.');
    },
  });
}

export function useFinishOnboarding() {
  return useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/onboarding-complete', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to complete onboarding');
    },
    onSuccess: async () => {
      toast.success('Welcome to Qorobi!');

      // Confirm `subscription_active` is true in our DB before redirecting.
      // The middleware gates /overview on `sessionClaims.metadata.subscriptionActive`,
      // which depends on the Paddle webhook → Clerk REST → session-cookie pipeline.
      // Polling our DB short-circuits that timing and tells us exactly when the
      // webhook has actually flipped the business row.
      let subscriptionActive = false;
      for (let i = 0; i < 10; i++) {
        try {
          const status = await getBillingStatus();
          if (status.subscription_active) {
            subscriptionActive = true;
            break;
          }
        } catch {
          // network blip — keep polling
        }
        await new Promise((r) => setTimeout(r, 1000));
      }

      // Refresh the Clerk session JWT so the cookie picks up the freshly-merged
      // `onboardingComplete: true` (and `subscriptionActive: true` if the webhook
      // landed via the merging metadata endpoint). Without this, middleware
      // reads stale claims on the next navigation and bounces us back.
      try {
        if (typeof window !== 'undefined' && window.Clerk?.session) {
          await window.Clerk.session.reload();
        }
      } catch {
        // best-effort; the hard nav below will still trigger middleware
      }

      // Hard-nav: lets middleware re-evaluate against the refreshed cookie.
      // If for some reason subscription is still inactive, send them to
      // /subscribe rather than letting middleware do a visible bounce.
      window.location.href = subscriptionActive ? '/overview' : '/subscribe';
    },
    onError: () => {
      toast.error('Something went wrong. Please try again.');
    },
  });
}
