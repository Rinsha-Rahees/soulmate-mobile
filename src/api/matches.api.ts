// Matches API — matches are created server-side only (the `try_create_match`
// trigger on `swipes`, see supabase/schema.sql), so there is no client
// `createMatch`. This layer just reads them and supports unmatching.
import { ApiResponse, Match, NewMatch } from '@/types';
import { supabase } from './supabase';
import { getProfileSummaries } from './profiles.api';

const mapMatchRow = (row: any): Match => ({
  id: row.id,
  userA: row.user_a,
  userB: row.user_b,
  compatibilityScore: row.compatibility_score,
  createdAt: row.created_at,
});

/** All matches involving the current user, newest first. */
export const getMatches = async (userId: string): Promise<ApiResponse<Match[]>> => {
  try {
    const { data, error } = await supabase
      .from('matches')
      .select('*')
      .or(`user_a.eq.${userId},user_b.eq.${userId}`)
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message, success: false };
    return { data: (data || []).map(mapMatchRow), error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/**
 * "New matches" for the avatar row atop Matches — matches whose
 * conversation has no messages yet (last_message is null). Each conversation
 * exists from the instant the match does (auto-created by a trigger), so
 * this is just "haven't said anything yet" rather than a separate concept.
 */
export const getNewMatches = async (userId: string, limit: number = 10): Promise<ApiResponse<NewMatch[]>> => {
  try {
    const { data: conversations, error } = await supabase
      .from('conversations')
      .select('id, match_id, user_a, user_b, created_at')
      .or(`user_a.eq.${userId},user_b.eq.${userId}`)
      .is('last_message', null)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) return { data: null, error: error.message, success: false };
    if (!conversations || conversations.length === 0) return { data: [], error: null, success: true };

    const otherUserIds = conversations.map((c) => (c.user_a === userId ? c.user_b : c.user_a));
    const summariesRes = await getProfileSummaries(otherUserIds);
    if (!summariesRes.success) return { data: null, error: summariesRes.error, success: false };
    const byUserId = new Map((summariesRes.data || []).map((s) => [s.userId, s]));

    const newMatches: NewMatch[] = conversations
      .map((c) => {
        const otherUserId = c.user_a === userId ? c.user_b : c.user_a;
        const summary = byUserId.get(otherUserId);
        if (!summary) return null;
        return {
          matchId: c.match_id,
          conversationId: c.id,
          userId: otherUserId,
          name: summary.name,
          photoUrl: summary.photoUrl,
        };
      })
      .filter((m): m is NewMatch => m !== null);

    return { data: newMatches, error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/** Delete a match — cascades to its conversation and messages. */
export const unmatch = async (matchId: string): Promise<ApiResponse<boolean>> => {
  try {
    const { error } = await supabase.from('matches').delete().eq('id', matchId);
    if (error) return { data: false, error: error.message, success: false };
    return { data: true, error: null, success: true };
  } catch (err) {
    return { data: false, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

export const matchesApi = { getMatches, getNewMatches, unmatch };

export default matchesApi;
