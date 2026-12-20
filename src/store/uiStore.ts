// uiStore — cross-cutting, non-persisted UI state: which bottom sheet is
// currently open. Not persisted (these should always start closed on a
// fresh app launch) and deliberately small — screen-local UI (chat input
// draft, attach/call dropdowns, swipe-drag position) stays as component
// state per the plan's state-management split.
import { create } from 'zustand';

interface UIStore {
  isFilterSheetOpen: boolean;
  isComplimentSheetOpen: boolean;
  matchCelebrationFor: string | null; // auth user id of the matched user, or null
  /** auth user ids liked/passed this session — hides them instantly, before the discovery query refetches. */
  swipedUserIds: Record<string, true>;
  markSwiped: (userId: string) => void;

  openFilterSheet: () => void;
  closeFilterSheet: () => void;
  openComplimentSheet: () => void;
  closeComplimentSheet: () => void;
  showMatchCelebration: (profileId: string) => void;
  dismissMatchCelebration: () => void;
}

export const useUIStore = create<UIStore>((set) => ({
  isFilterSheetOpen: false,
  isComplimentSheetOpen: false,
  matchCelebrationFor: null,
  swipedUserIds: {},

  markSwiped: (userId) => set((s) => ({ swipedUserIds: { ...s.swipedUserIds, [userId]: true } })),
  openFilterSheet: () => set({ isFilterSheetOpen: true }),
  closeFilterSheet: () => set({ isFilterSheetOpen: false }),
  openComplimentSheet: () => set({ isComplimentSheetOpen: true }),
  closeComplimentSheet: () => set({ isComplimentSheetOpen: false }),
  showMatchCelebration: (profileId) => set({ matchCelebrationFor: profileId }),
  dismissMatchCelebration: () => set({ matchCelebrationFor: null }),
}));

export default useUIStore;
