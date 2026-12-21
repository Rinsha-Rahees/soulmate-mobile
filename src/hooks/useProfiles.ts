import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { UserProfile, DiscoveryFilters } from '@/types';
import { getProfile, getCurrentProfile, updateProfile, getDiscoveryProfiles } from '@/api/profiles.api';
import { useProfileStore } from '@/store/profileStore';
import { useAuthStore } from '@/store/authStore';

/** Fetch the signed-in user's own profile, refreshing profileStore's cache. */
export const useCurrentProfile = (userId: string | undefined) => {
  const setCurrentProfile = useProfileStore((state) => state.setCurrentProfile);

  const query = useQuery({
    queryKey: ['currentProfile', userId],
    queryFn: async () => {
      if (!userId) throw new Error('Not authenticated');
      const result = await getCurrentProfile(userId);
      if (!result.success) throw new Error(result.error || 'Could not load your profile');
      return result.data;
    },
    enabled: !!userId,
    staleTime: 0,
    retry: 2,
  });

  // Sync both cached and newly fetched results. A query that resolves after
  // sign-out must never replace the next account's profile.
  useEffect(() => {
    if (userId && query.data !== undefined && useAuthStore.getState().session?.user?.id === userId) {
      setCurrentProfile(query.data);
    }
  }, [query.data, userId, setCurrentProfile]);

  return query;
};

/** Fetch a specific user's profile (Detail screen) */
export const useProfile = (userId: string) => {
  return useQuery({
    queryKey: ['profile', userId],
    queryFn: () => getProfile(userId),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
    retry: 2,
  });
};

/** Update the signed-in user's profile */
export const useUpdateProfile = (userId: string) => {
  const queryClient = useQueryClient();
  const updateCurrentProfile = useProfileStore((state) => state.updateCurrentProfile);

  return useMutation({
    mutationFn: (updates: Record<string, unknown>) => updateProfile(userId, updates),
    onMutate: async (updates) => {
      updateCurrentProfile(updates as Partial<UserProfile>);
      return updates;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', userId] });
      queryClient.invalidateQueries({ queryKey: ['currentProfile'] });
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', userId] });
    },
  });
};

/** Discovery feed — SQL-backed query (see profiles.api getDiscoveryProfiles) with the Filters sheet's facets applied. */
export const useDiscoveryProfiles = (currentUserId: string, limit: number = 20, filters?: DiscoveryFilters) => {
  return useQuery({
    queryKey: ['discoveryProfiles', currentUserId, limit, filters],
    queryFn: () => getDiscoveryProfiles(currentUserId, limit, filters),
    enabled: !!currentUserId,
    staleTime: 2 * 60 * 1000,
  });
};
