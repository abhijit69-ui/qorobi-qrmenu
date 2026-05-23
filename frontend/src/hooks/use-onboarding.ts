import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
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
  const router = useRouter();

  return useMutation({
    mutationFn: async () => {
      await new Promise((r) => setTimeout(r, 800));
    },
    onSuccess: () => {
      toast.success('Welcome to Servora!');
      router.push('/overview');
    },
  });
}
