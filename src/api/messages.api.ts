// Messages/Conversations API. Conversations are auto-created server-side
// the instant a match exists (see supabase/schema.sql's
// create_conversation_for_match trigger) — there is no client
// "get or create" call. Realtime message delivery and the ephemeral typing
// indicator both live here too, since they're channel plumbing around the
// same conversation id.
import { ApiResponse, Conversation, ConversationThread, Message, TypingEvent } from '@/types';
import { supabase } from './supabase';
import { getProfileSummaries } from './profiles.api';
import type { RealtimeChannel } from '@supabase/supabase-js';

const mapConversationRow = (row: any): Conversation => ({
  id: row.id,
  matchId: row.match_id,
  userA: row.user_a,
  userB: row.user_b,
  lastMessage: row.last_message,
  lastMessageAt: row.last_message_at,
  createdAt: row.created_at,
});

const mapMessageRow = (row: any): Message => ({
  id: row.id,
  conversationId: row.conversation_id,
  senderId: row.sender_id,
  content: row.content,
  mediaUrl: row.image_url,
  createdAt: row.created_at,
  readAt: row.read_at,
});

/**
 * Every conversation for this user that has at least one message, newest
 * first, each labeled with the other participant's name/photo and how many
 * of their messages are unread. Conversations with no messages yet show up
 * in `getNewMatches` (matches.api.ts) instead, matching the design's split
 * between the "new matches" row and the threads list.
 */
export const getConversationThreads = async (userId: string): Promise<ApiResponse<ConversationThread[]>> => {
  try {
    const { data: conversations, error } = await supabase
      .from('conversations')
      .select('*')
      .or(`user_a.eq.${userId},user_b.eq.${userId}`)
      .not('last_message', 'is', null)
      .order('last_message_at', { ascending: false });

    if (error) return { data: null, error: error.message, success: false };
    if (!conversations || conversations.length === 0) return { data: [], error: null, success: true };

    const otherUserIds = conversations.map((c) => (c.user_a === userId ? c.user_b : c.user_a));
    const summariesRes = await getProfileSummaries(otherUserIds);
    if (!summariesRes.success) return { data: null, error: summariesRes.error, success: false };
    const byUserId = new Map((summariesRes.data || []).map((s) => [s.userId, s]));

    const conversationIds = conversations.map((c) => c.id);
    const { data: unread } = await supabase
      .from('messages')
      .select('conversation_id')
      .in('conversation_id', conversationIds)
      .neq('sender_id', userId)
      .is('read_at', null);

    const unreadCounts = new Map<string, number>();
    (unread || []).forEach((m: any) => {
      unreadCounts.set(m.conversation_id, (unreadCounts.get(m.conversation_id) || 0) + 1);
    });

    const threads: ConversationThread[] = conversations
      .map((c) => {
        const otherUserId = c.user_a === userId ? c.user_b : c.user_a;
        const summary = byUserId.get(otherUserId);
        if (!summary) return null;
        return {
          ...mapConversationRow(c),
          otherUserId,
          otherName: summary.name,
          otherPhotoUrl: summary.photoUrl,
          otherVerified: summary.verified,
          unreadCount: unreadCounts.get(c.id) || 0,
        };
      })
      .filter((t): t is ConversationThread => t !== null);

    return { data: threads, error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/** One conversation by id (used when opening Chat from the match-celebration overlay). */
export const getConversation = async (conversationId: string): Promise<ApiResponse<Conversation>> => {
  try {
    const { data, error } = await supabase.from('conversations').select('*').eq('id', conversationId).single();
    if (error) return { data: null, error: error.message, success: false };
    return { data: mapConversationRow(data), error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/** The conversation for a given match, however it needs to be looked up (e.g. straight off a fresh match). */
export const getConversationForMatch = async (matchId: string): Promise<ApiResponse<Conversation>> => {
  try {
    const { data, error } = await supabase.from('conversations').select('*').eq('match_id', matchId).single();
    if (error) return { data: null, error: error.message, success: false };
    return { data: mapConversationRow(data), error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/** Messages in a conversation, oldest first (chat reads top-to-bottom). */
export const getMessages = async (conversationId: string, limit: number = 100): Promise<ApiResponse<Message[]>> => {
  try {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) return { data: null, error: error.message, success: false };
    return { data: (data || []).map(mapMessageRow), error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/** Send a text message. `conversations.last_message[_at]` updates via trigger. */
export const sendMessage = async (conversationId: string, senderId: string, content: string): Promise<ApiResponse<Message>> => {
  try {
    const { data, error } = await supabase
      .from('messages')
      .insert({ conversation_id: conversationId, sender_id: senderId, content })
      .select()
      .single();

    if (error) return { data: null, error: error.message, success: false };
    return { data: mapMessageRow(data), error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/** Mark every message from the *other* participant as read. */
export const markConversationRead = async (conversationId: string, userId: string): Promise<ApiResponse<boolean>> => {
  try {
    const { error } = await supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .neq('sender_id', userId)
      .is('read_at', null);

    if (error) return { data: false, error: error.message, success: false };
    return { data: true, error: null, success: true };
  } catch (err) {
    return { data: false, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/**
 * Subscribe to new messages in a conversation via Postgres Changes. Returns
 * an unsubscribe function. This is the `conversation:{id}` channel from the
 * implementation plan.
 */
export const subscribeToMessages = (conversationId: string, onMessage: (message: Message) => void): (() => void) => {
  const channel = supabase
    .channel(`conversation:${conversationId}:messages`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
      (payload) => onMessage(mapMessageRow(payload.new))
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

/**
 * Ephemeral typing indicator on the same conversation channel, via
 * Broadcast (not persisted — nothing to migrate/clean up). Returns a
 * `sendTyping` function and an unsubscribe function; `onTyping` fires for
 * the *other* participant's events only (self-broadcasts are filtered by
 * caller passing its own userId).
 */
export const subscribeToTyping = (
  conversationId: string,
  selfUserId: string,
  onTyping: (event: TypingEvent) => void
): { sendTyping: (isTyping: boolean) => void; unsubscribe: () => void } => {
  const channel: RealtimeChannel = supabase.channel(`conversation:${conversationId}:typing`, {
    config: { broadcast: { self: false } },
  });

  channel
    .on('broadcast', { event: 'typing' }, (payload) => {
      const body = payload.payload as TypingEvent;
      if (body.userId !== selfUserId) onTyping(body);
    })
    .subscribe();

  return {
    sendTyping: (isTyping: boolean) => {
      channel.send({ type: 'broadcast', event: 'typing', payload: { userId: selfUserId, isTyping } });
    },
    unsubscribe: () => {
      supabase.removeChannel(channel);
    },
  };
};

export const messagesApi = {
  getConversationThreads,
  getConversation,
  getConversationForMatch,
  getMessages,
  sendMessage,
  markConversationRead,
  subscribeToMessages,
  subscribeToTyping,
};

export default messagesApi;
