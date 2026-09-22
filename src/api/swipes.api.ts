import { ApiResponse, Swipe, SwipeAction, ComplimentHighlightType } from '@/types';
import { supabase } from './supabase';

interface CreateSwipeInput {
  swiperId: string;
  swipedId: string;
  action: SwipeAction;
  complimentNote?: string;
  complimentHighlightType?: ComplimentHighlightType;
  complimentHighlightRef?: string;
}

const mapRow = (row: any): Swipe => ({
  id: row.id,
  swiperId: row.swiper_id,
  swipedId: row.swiped_id,
  action: row.action,
  complimentNote: row.compliment_note,
  complimentHighlightType: row.compliment_highlight_type,
  complimentHighlightRef: row.compliment_highlight_ref,
  createdAt: row.created_at,
});

/** Record a like/pass, optionally with a compliment (highlight + note) */
export const createSwipe = async (input: CreateSwipeInput): Promise<ApiResponse<Swipe>> => {
  try {
    const { data, error } = await supabase
      .from('swipes')
      .insert({
        swiper_id: input.swiperId,
        swiped_id: input.swipedId,
        action: input.action,
        compliment_note: input.complimentNote || null,
        compliment_highlight_type: input.complimentHighlightType || null,
        compliment_highlight_ref: input.complimentHighlightRef || null,
      })
      .select()
      .single();

    if (error) return { data: null, error: error.message, success: false };
    return { data: mapRow(data), error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/**
 * After a 'like' swipe, check whether it just completed a mutual match
 * (the DB trigger in schema.sql inserts the `matches` row synchronously,
 * so this read immediately after the insert is reliable). Returns the
 * match's id (so the caller can look up its auto-created conversation) or
 * null when there's no mutual match yet.
 */
export const checkForMatch = async (userA: string, userB: string): Promise<ApiResponse<{ id: string } | null>> => {
  try {
    const { data, error } = await supabase
      .from('matches')
      .select('id')
      .or(`and(user_a.eq.${userA},user_b.eq.${userB}),and(user_a.eq.${userB},user_b.eq.${userA})`)
      .maybeSingle();

    if (error) return { data: null, error: error.message, success: false };
    return { data: data ? { id: data.id } : null, error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

export const swipesApi = { createSwipe, checkForMatch };

export default swipesApi;
