// useDiscoveryQueue — the Discover screen's data source. Wraps the real
// Supabase-backed discovery query (see profiles.api's getDiscoveryProfiles).
// The Filters sheet's selections (filterStore) are applied server-side via
// query clauses.
import { useDiscoveryProfiles } from './useProfiles';
import { UserProfile } from '@/types';
import { useFilterStore } from '@/store/filterStore';

interface UseDiscoveryQueueResult {
  queue: UserProfile[];
  isLoading: boolean;
  refetch: () => void;
}

export function useDiscoveryQueue(currentUserId: string | undefined): UseDiscoveryQueueResult {
  const filters = useFilterStore((s) => s.filters);
  const query = useDiscoveryProfiles(currentUserId || '', 20, filters);

  const queue = query.data?.success ? query.data.data || [] : [];

  return {
    queue,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}

export default useDiscoveryQueue;
