import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { syncOwner } from '@/lib/api/auth';
import { createBusiness } from '@/lib/api/businesses';
import { createBranch, CreateBranchPayload } from '@/lib/api/branches';
import { useBranchStore } from '@/stores/branch-store';

export function useCreateBusiness() {
  const { setCurrentBusiness } = useBranchStore();

  return useMutation({
    mutationFn: async (name: string) => {
      await syncOwner();
      return createBusiness(name);
    },
    onSuccess: (business) => {
      setCurrentBusiness(business);
    },
    onError: () => {
      toast.error('Failed to create business. Please try again.');
    },
  });
}

export function useCreateBranch() {
  const { setCurrentBranch } = useBranchStore();

  return useMutation({
    mutationFn: (payload: CreateBranchPayload) => createBranch(payload),
    onSuccess: (branch) => {
      setCurrentBranch(branch);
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
