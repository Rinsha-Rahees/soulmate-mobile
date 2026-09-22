import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile } from '@/types';

/**
 * Profile Store
 *
 * Manages current user's profile cache and state.
 * Used to reduce API calls and provide offline access to user data.
 */

interface ProfileStore {
  currentProfile: UserProfile | null;
  isProfileLoading: boolean;
  profileError: string | null;
  lastProfileFetchedAt: number | null;

  setCurrentProfile: (profile: UserProfile | null) => void;
  setIsProfileLoading: (isLoading: boolean) => void;
  setProfileError: (error: string | null) => void;
  updateCurrentProfile: (updates: Partial<UserProfile>) => void;
  clearProfile: () => void;

  // Optimistic updates
  updateProfileOptimistic: (updates: Partial<UserProfile>) => void;
  revertProfileOptimistic: () => void;
}

interface ProfileStoreState extends ProfileStore {
  optimisticProfile: UserProfile | null;
}

const initialState = {
  currentProfile: null,
  isProfileLoading: false,
  profileError: null,
  lastProfileFetchedAt: null,
  optimisticProfile: null,
};

type PersistedProfileState = Pick<ProfileStoreState, 'currentProfile' | 'lastProfileFetchedAt'>;

export const useProfileStore = create<ProfileStoreState>()(
  persist<ProfileStoreState, [], [], PersistedProfileState>(
    (set, get) => ({
      ...initialState,

      setCurrentProfile: (profile) => {
        set({
          currentProfile: profile,
          profileError: null,
          lastProfileFetchedAt: Date.now(),
        });
      },

      setIsProfileLoading: (isLoading) => set({ isProfileLoading: isLoading }),

      setProfileError: (error) => set({ profileError: error }),

      updateCurrentProfile: (updates) => {
        const current = get().currentProfile;
        if (current) {
          set({
            currentProfile: { ...current, ...updates },
            lastProfileFetchedAt: Date.now(),
          });
        }
      },

      updateProfileOptimistic: (updates) => {
        const current = get().currentProfile;
        if (current) {
          set({
            optimisticProfile: { ...current },
            currentProfile: { ...current, ...updates },
          });
        }
      },

      revertProfileOptimistic: () => {
        const optimistic = get().optimisticProfile;
        if (optimistic) {
          set({
            currentProfile: optimistic,
            optimisticProfile: null,
          });
        }
      },

      clearProfile: () => set(initialState),
    }),
    {
      name: 'profile-store',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      partialize: (state) => ({
        currentProfile: state.currentProfile,
        lastProfileFetchedAt: state.lastProfileFetchedAt,
      }),
    }
  )
);

// Selectors
export const selectCurrentProfile = (state: ProfileStore) => state.currentProfile;
export const selectIsProfileLoading = (state: ProfileStore) =>
  state.isProfileLoading;
export const selectProfileError = (state: ProfileStore) => state.profileError;
export const selectLastProfileFetchedAt = (state: ProfileStore) =>
  state.lastProfileFetchedAt;
export const selectProfileCompletion = (state: ProfileStore) => {
  const profile = state.currentProfile;
  if (!profile) return 0;

  const filledFields = [
    profile.name,
    profile.dob,
    profile.gender,
    profile.heightCm,
    profile.bio,
  ].filter(Boolean).length;

  return Math.round((filledFields / 5) * 100);
};
