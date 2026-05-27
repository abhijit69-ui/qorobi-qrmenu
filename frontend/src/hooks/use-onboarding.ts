import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { syncOwner } from '@/lib/api/auth';
import { createBusiness, getBusinesses, updateBusiness } from '@/lib/api/businesses';
import { createBranch, CreateBranchPayload } from '@/lib/api/branches';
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

      // Reload session to get fresh token with onboardingComplete: true
      if (typeof window !== 'undefined' && window.Clerk?.session) {
        await window.Clerk.session.reload();
      }

      // Hard redirect — forces browser to send fresh cookie to middleware
      // router.push() reuses stale cookie and middleware bounces back to onboarding
      window.location.href = '/overview';
    },
    onError: () => {
      toast.error('Something went wrong. Please try again.');
    },
  });
}
