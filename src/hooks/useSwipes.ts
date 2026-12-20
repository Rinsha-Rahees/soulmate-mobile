import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createSwipe, checkForMatch } from '@/api/swipes.api';
import { getConversationForMatch } from '@/api/messages.api';
import { SwipeAction, ComplimentHighlightType } from '@/types';

interface SwipeInput {
  swiperId: string;
  swipedId: string;
  action: SwipeAction;
  complimentNote?: string;
  complimentHighlightType?: ComplimentHighlightType;
  complimentHighlightRef?: string;
}

interface SwipeResult {
  matched: boolean;
  /** The matched conversation's id, so a "Send a message" tap can deep-link
   *  straight into Chat. */
  conversationId: string | null;
  /** The matched match's id, so Chat can unmatch (e.g. on block). */
  matchId: string | null;
}

/**
 * Records a like/pass and, on 'like', immediately checks whether it
 * completed a mutual match (the schema's trigger creates the `matches` row
 * synchronously on insert, and a second trigger creates its `conversations`
 * row) — this is what drives the match celebration overlay, ahead of the
 * Realtime `user:{id}` channel that also picks up matches created by the
 * *other* person's swipe.
 */
export const useCreateSwipe = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: SwipeInput): Promise<SwipeResult> => {
      const swipeRes = await createSwipe(input);
      // A failed insert must surface as an error — returning "not matched"
      // here is what used to let a swipe silently not save, so the same
      // profile came back in the feed on the next load.
      if (!swipeRes.success) throw new Error(swipeRes.error || 'Could not save your swipe');
      if (input.action !== 'like') {
        return { matched: false, conversationId: null, matchId: null };
      }

      const matchRes = await checkForMatch(input.swiperId, input.swipedId);
      if (!matchRes.success || !matchRes.data) {
        return { matched: false, conversationId: null, matchId: null };
      }

      const convRes = await getConversationForMatch(matchRes.data.id);
      return {
        matched: true,
        conversationId: convRes.success && convRes.data ? convRes.data.id : null,
        matchId: matchRes.data.id,
      };
    },
    onSuccess: (result, input) => {
      queryClient.invalidateQueries({ queryKey: ['discoveryProfiles', input.swiperId] });
      // A swipe here always resolves a pending "like" one way or another —
      // to a Match (liked back) or a dismissal (passed) — so the Likes list
      // must drop that person either way. When it did match, the new
      // matches/threads lists need refreshing too.
      queryClient.invalidateQueries({ queryKey: ['likesReceived'] });
      if (result.matched) {
        queryClient.invalidateQueries({ queryKey: ['matches'] });
        queryClient.invalidateQueries({ queryKey: ['newMatches'] });
        queryClient.invalidateQueries({ queryKey: ['conversationThreads'] });
      }
    },
  });
};

export default useCreateSwipe;
