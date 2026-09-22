// useMessages — the Chat screen's data: initial message fetch + realtime
// delivery + the ephemeral typing indicator + read receipts, all backed
// directly by Supabase (Postgres + Realtime).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getMessages,
  sendMessage as apiSendMessage,
  markConversationRead,
  subscribeToMessages,
  subscribeToTyping,
} from '@/api/messages.api';
import { Message } from '@/types';

interface UseChatMessagesOptions {
  conversationId: string;
  currentUserId: string | undefined;
}

export function useChatMessages({ conversationId, currentUserId }: UseChatMessagesOptions) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  // Load history + subscribe to new messages.
  useEffect(() => {
    if (!conversationId) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    getMessages(conversationId).then((res) => {
      if (cancelled) return;
      if (res.success) setMessages(res.data || []);
      setIsLoading(false);
    });

    const unsubscribe = subscribeToMessages(conversationId, (message) => {
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [conversationId]);

  // Mark the other participant's messages read whenever the thread is open
  // and changes (new incoming messages included).
  useEffect(() => {
    if (!conversationId || !currentUserId) return;
    markConversationRead(conversationId, currentUserId).then(() => {
      queryClient.invalidateQueries({ queryKey: ['conversationThreads'] });
    });
  }, [conversationId, currentUserId, messages.length, queryClient]);

  const sendMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed || !currentUserId) return;

      const res = await apiSendMessage(conversationId, currentUserId, trimmed);
      if (res.success && res.data) {
        setMessages((prev) => (prev.some((m) => m.id === res.data!.id) ? prev : [...prev, res.data!]));
        queryClient.invalidateQueries({ queryKey: ['conversationThreads'] });
      }
    },
    [conversationId, currentUserId, queryClient]
  );

  return { messages, isLoading, sendMessage };
}

/** Ephemeral typing indicator — Realtime Broadcast, not persisted to a table. */
export function useTypingIndicator(conversationId: string, currentUserId: string | undefined) {
  const [otherIsTyping, setOtherIsTyping] = useState(false);
  const sendTypingRef = useRef<((isTyping: boolean) => void) | null>(null);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!conversationId || !currentUserId) return;

    const { sendTyping, unsubscribe } = subscribeToTyping(conversationId, currentUserId, (event) => {
      setOtherIsTyping(event.isTyping);
      if (event.isTyping) {
        if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
        stopTimerRef.current = setTimeout(() => setOtherIsTyping(false), 4000);
      }
    });
    sendTypingRef.current = sendTyping;

    return () => {
      unsubscribe();
      sendTypingRef.current = null;
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    };
  }, [conversationId, currentUserId]);

  const notifyTyping = useCallback((isTyping: boolean) => {
    sendTypingRef.current?.(isTyping);
  }, []);

  return { otherIsTyping, notifyTyping };
}

export default useChatMessages;
