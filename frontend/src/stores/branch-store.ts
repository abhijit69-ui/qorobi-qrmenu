import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Selection store.
 *
 * We persist only the *ids* of the user's currently selected business and
 * branch. The live `Business` / `Branch` objects are derived from the
 * React Query cache via `useCurrentBusiness` / `useCurrentBranch`, so:
 *
 *   1. There's no drift between the cache and "what's selected" —
 *      mutations that update the cache automatically flow through to
 *      every consumer of the current selection.
 *   2. localStorage writes stay tiny (two short strings vs two full rows).
 *   3. After reload, the stored ids resolve against the freshly fetched
 *      lists rather than reviving stale snapshots.
 */
interface BranchStore {
  currentBusinessId: string | null;
  currentBranchId: string | null;
  setCurrentBusinessId: (id: string | null) => void;
  setCurrentBranchId: (id: string | null) => void;
  reset: () => void;
}

export const useBranchStore = create<BranchStore>()(
  persist(
    (set) => ({
      currentBusinessId: null,
      currentBranchId: null,
      setCurrentBusinessId: (id) =>
        // Switching business invalidates the current branch — the
        // existence-check effect in `useBranches` then auto-picks the
        // new business's first branch on the next render. Without this
        // reset the UI would briefly show the previous business's
        // branch alongside the new business name.
        set({ currentBusinessId: id, currentBranchId: null }),
      setCurrentBranchId: (id) => set({ currentBranchId: id }),
      reset: () => set({ currentBusinessId: null, currentBranchId: null }),
    }),
    {
      name: 'qorobi-branch', // persists to localStorage
      version: 1,
      // Migrate the v0 shape (full Business / Branch objects) → v1 (ids only).
      // Existing users will have `{ currentBusiness: {...}, currentBranch: {...} }`
      // in localStorage; this extracts their ids on first load and leaves
      // a clean v1 snapshot afterwards.
      migrate: (persisted, version) => {
        if (version < 1 && persisted && typeof persisted === 'object') {
          const old = persisted as {
            currentBusiness?: { id?: string } | null;
            currentBranch?: { id?: string } | null;
          };
          return {
            currentBusinessId: old.currentBusiness?.id ?? null,
            currentBranchId: old.currentBranch?.id ?? null,
          } as BranchStore;
        }
        return persisted as BranchStore;
      },
    },
  ),
);
