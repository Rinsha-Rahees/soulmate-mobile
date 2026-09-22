import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { UserProfile, DiscoveryFilters } from '@/types';
import { getProfile, getCurrentProfile, updateProfile, getDiscoveryProfiles } from '@/api/profiles.api';
import { useProfileStore } from '@/store/profileStore';

/** Fetch the signed-in user's own profile, refreshing profileStore's cache. */
export const useCurrentProfile = (enabled: boolean = true) => {
  const setCurrentProfile = useProfileStore((state) => state.setCurrentProfile);

  return useQuery({
    queryKey: ['currentProfile'],
    queryFn: async () => {
      const result = await getCurrentProfile();
      if (result.success && result.data) setCurrentProfile(result.data);
      return result;
    },
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 2,
  });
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
