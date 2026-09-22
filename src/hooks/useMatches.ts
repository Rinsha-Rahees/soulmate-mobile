// useMatches — data for the Matches screen: the "new matches" avatar row
// and the conversation-threads list, both backed directly by Supabase.
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getMatches, getNewMatches, unmatch } from '@/api/matches.api';
import { getConversationThreads } from '@/api/messages.api';
import { ConversationThread, NewMatch } from '@/types';

export const useMatches = (userId: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['matches', userId],
    queryFn: () => getMatches(userId),
    enabled: enabled && !!userId,
    staleTime: 2 * 60 * 1000,
  });
};

/** New-matches avatar row. */
export const useNewMatches = (userId: string | undefined) => {
  const query = useQuery({
    queryKey: ['newMatches', userId],
    queryFn: () => getNewMatches(userId as string),
    enabled: !!userId,
    staleTime: 60 * 1000,
  });

  const newMatches: NewMatch[] = query.data?.success ? query.data.data || [] : [];

  return { newMatches, isLoading: query.isLoading, refetch: query.refetch };
};

/** Conversation-threads list. */
export const useConversationThreads = (userId: string | undefined) => {
  const query = useQuery({
    queryKey: ['conversationThreads', userId],
    queryFn: () => getConversationThreads(userId as string),
    enabled: !!userId,
    staleTime: 30 * 1000,
  });

  const threads: ConversationThread[] = query.data?.success ? query.data.data || [] : [];

  return { threads, isLoading: query.isLoading, refetch: query.refetch };
};

export const useUnmatch = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (matchId: string) => unmatch(matchId),
    onSuccess: (result) => {
      if (result.success) {
        queryClient.invalidateQueries({ queryKey: ['matches'] });
        queryClient.invalidateQueries({ queryKey: ['newMatches'] });
        queryClient.invalidateQueries({ queryKey: ['conversationThreads'] });
      }
    },
  });
};

export default useMatches;
