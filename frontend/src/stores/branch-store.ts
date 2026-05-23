import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Branch, Business } from '@/types/api';

interface BranchStore {
  currentBusiness: Business | null;
  currentBranch: Branch | null;
  setCurrentBusiness: (business: Business) => void;
  setCurrentBranch: (branch: Branch) => void;
  reset: () => void;
}

export const useBranchStore = create<BranchStore>()(
  persist(
    (set) => ({
      currentBusiness: null,
      currentBranch: null,
      setCurrentBusiness: (business) => set({ currentBusiness: business }),
      setCurrentBranch: (branch) => set({ currentBranch: branch }),
      reset: () => set({ currentBusiness: null, currentBranch: null }),
    }),
    {
      name: 'servora-branch', // persists to localStorage
    },
  ),
);
