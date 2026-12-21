// ChatScreen — real-time 1:1 conversation. Matches SoulMate.dc.html's `isChat`
// screen: back button + circular avatar + name/subtitle header, a message
// list with self bubbles (green/paper, rounded except bottom-right) and
// other-person bubbles (white/ink/bordered, rounded except bottom-left), a
// typing-indicator bubble, and a text input + circular send button. The
// header has a phone button that starts a real in-app voice call (WebRTC,
// see services/callEngine.ts). The design's Attach menu is still skipped —
// there's no media-upload infrastructure behind it, and a non-functional
// button would be dishonest UI.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useChatMessages, useTypingIndicator } from '@/hooks/useMessages';
import { useUnmatch } from '@/hooks/useMatches';
import { useBlockUser, useReportUser } from '@/hooks/useSafety';
import { BlockReportSheet } from '@/components/safety/BlockReportSheet';
import { ReportReason } from '@/api/safety.api';
import { Message } from '@/types';
import { useCallStore } from '@/store/callStore';
import { startCall } from '@/services/callEngine';
import { FEATURES } from '@/config/features';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { MatchesList, MatchChatParams } from './MatchesScreen';

type ChatRouteParams = {
  Chat: {
    conversationId: string;
    matchId?: string | null;
    otherUserId: string;
    otherName: string;
    otherPhotoUrl: string | null;
  };
};

const BackIcon = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M15 18l-6-6 6-6" />
  </Svg>
);

const PhoneIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
  </Svg>
);

const ShieldIcon = () => (
  <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke={colors.muted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6l7-3z" />
  </Svg>
);

const SendIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
);

function formatMatchedSubtitle(): string {
  return 'Say hello 👋';
}

function formatBubbleTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export const ChatScreen: React.FC = () => {
  const { isDesktop, contentWidth } = useResponsiveLayout();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<ChatRouteParams, 'Chat'>>();
  const { conversationId, matchId, otherUserId, otherName, otherPhotoUrl } = route.params;
  const conversationListWidth = Math.min(350, Math.max(260, Math.floor(contentWidth * 0.35)));
  const goBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('MatchesList');
  };
  const openOtherConversation = (params: MatchChatParams) => {
    if (params.conversationId !== conversationId) navigation.replace('Chat', params);
  };

  const currentUserId = useAuthStore((s) => s.session?.user?.id);
  const { messages, isLoading, sendMessage } = useChatMessages({
    conversationId,
    currentUserId,
  });
  const { otherIsTyping, notifyTyping } = useTypingIndicator(conversationId, currentUserId);
  const { mutate: unmatch } = useUnmatch();
  const { mutate: blockUser } = useBlockUser();
  const { mutate: reportUser } = useReportUser();
  const [isSafetySheetOpen, setSafetySheetOpen] = useState(false);
  const callPhase = useCallStore((st) => st.phase);

  const handleCall = useCallback(() => {
    void startCall({
      conversationId,
      calleeId: otherUserId,
      peer: { userId: otherUserId, name: otherName, photoUrl: otherPhotoUrl },
    });
  }, [conversationId, otherUserId, otherName, otherPhotoUrl]);

  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList<Message>>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (messages.length > 0) {
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    }
  }, [messages.length, otherIsTyping]);

  const handleChangeDraft = useCallback(
    (text: string) => {
      setDraft(text);
      notifyTyping(text.length > 0);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => notifyTyping(false), 2500);
    },
    [notifyTyping]
  );

  const handleSend = useCallback(() => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    sendMessage(trimmed);
    setDraft('');
    notifyTyping(false);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
  }, [draft, sendMessage, notifyTyping]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  const didBlockRef = useRef(false);
  const handleBlock = useCallback(() => {
    if (currentUserId) blockUser({ blockerId: currentUserId, blockedId: otherUserId });
    if (matchId) unmatch(matchId);
    didBlockRef.current = true;
  }, [currentUserId, blockUser, otherUserId, matchId, unmatch]);

  const handleReportReason = useCallback(
    (reason: ReportReason) => {
      if (currentUserId) reportUser({ reporterId: currentUserId, reportedId: otherUserId, reason });
    },
    [currentUserId, reportUser, otherUserId]
  );

  const handleSafetySheetClose = useCallback(() => {
    setSafetySheetOpen(false);
    if (didBlockRef.current) {
      if (navigation.canGoBack()) navigation.goBack();
      else navigation.navigate('MatchesList');
    }
  }, [navigation]);

  const renderMessage = ({ item }: { item: Message }) => {
    const isSelf = item.senderId === currentUserId;
    return (
      <View style={[styles.bubbleRow, isSelf ? styles.bubbleRowSelf : styles.bubbleRowOther]}>
        <View style={[styles.bubble, isSelf ? styles.bubbleSelf : styles.bubbleOther]}>
          <Text style={[styles.bubbleText, isSelf ? styles.bubbleTextSelf : styles.bubbleTextOther]}>{item.content}</Text>
        </View>
        <Text style={[styles.bubbleTime, isSelf ? styles.bubbleTimeSelf : styles.bubbleTimeOther]}>{formatBubbleTime(item.createdAt)}</Text>
      </View>
    );
  };

  return (
    <View style={[styles.root, isDesktop && styles.desktopLayout]}>
      {isDesktop && (
        <View style={[styles.conversationList, { width: conversationListWidth }]}>
          <MatchesList onOpenChat={openOtherConversation} selectedConversationId={conversationId} />
        </View>
      )}
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={[styles.header, isDesktop && styles.desktopHeader]}>
        <TouchableOpacity onPress={goBack} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} style={styles.backBtn} accessibilityLabel="Back to matches">
          <BackIcon />
        </TouchableOpacity>
        <View style={styles.headerAvatar}>
          <Image source={{ uri: otherPhotoUrl || undefined }} style={StyleSheet.absoluteFill} contentFit="cover" />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.headerName} numberOfLines={1}>{otherName}</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>{formatMatchedSubtitle()}</Text>
        </View>
        {FEATURES.voiceCalls ? (
        <TouchableOpacity
            style={[styles.callBtn, callPhase !== 'idle' && { opacity: 0.4 }]}
            onPress={handleCall}
            disabled={callPhase !== 'idle'}
            accessibilityRole="button"
            accessibilityLabel={`Voice call ${otherName}`}
            hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
          >
            <PhoneIcon />
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity style={styles.shieldBtn} onPress={() => setSafetySheetOpen(true)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <ShieldIcon />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" color={colors.green} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={renderMessage}
          contentContainerStyle={[styles.listContent, isDesktop && styles.desktopMessages]}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListHeaderComponent={
            messages.length === 0 ? (
              <View style={styles.systemPill}>
                <Text style={styles.systemPillText}>You matched with {otherName}. Say hi!</Text>
              </View>
            ) : null
          }
          ListFooterComponent={
            otherIsTyping ? (
              <View style={[styles.bubbleRow, styles.bubbleRowOther]}>
                <View style={[styles.bubble, styles.bubbleOther, styles.typingBubble]}>
                  <View style={styles.typingDot} />
                  <View style={[styles.typingDot, { opacity: 0.7 }]} />
                  <View style={[styles.typingDot, { opacity: 0.4 }]} />
                </View>
              </View>
            ) : null
          }
        />
      )}

      <View style={[styles.inputBar, isDesktop && styles.desktopInputBar]}>
        <TextInput
          style={styles.input}
          placeholder="Type a message"
          placeholderTextColor={colors.mutedLight}
          value={draft}
          onChangeText={handleChangeDraft}
          multiline
          maxLength={1000}
          onKeyPress={isDesktop ? (event) => {
            const key = event.nativeEvent as typeof event.nativeEvent & { shiftKey?: boolean };
            if (key.key === 'Enter' && !key.shiftKey) {
              event.preventDefault();
              handleSend();
            }
          } : undefined}
        />
        <TouchableOpacity
          style={[styles.sendBtn, !draft.trim() && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!draft.trim()}
          accessibilityLabel="Send message"
          activeOpacity={0.85}
        >
          <SendIcon />
        </TouchableOpacity>
      </View>

      <BlockReportSheet
        visible={isSafetySheetOpen}
        name={otherName}
        onClose={handleSafetySheetClose}
        onBlock={handleBlock}
        onReport={handleReportReason}
      />
    </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  desktopLayout: { flexDirection: 'row' },
  conversationList: { borderRightWidth: 1, borderRightColor: colors.line },
  desktopHeader: { paddingHorizontal: 24, paddingVertical: 17, backgroundColor: colors.white },
  desktopMessages: { paddingHorizontal: 28, paddingTop: 24, paddingBottom: 18 },
  desktopInputBar: { paddingHorizontal: 24, paddingVertical: 18, backgroundColor: colors.white },
  centerFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.lineLight,
  },
  backBtn: { padding: 2 },
  headerAvatar: { width: 42, height: 42, borderRadius: 21, overflow: 'hidden', borderWidth: 2, borderColor: colors.line, backgroundColor: '#DCD6C6' },
  headerName: { fontFamily: 'Nunito_900Black', fontSize: 16, color: colors.ink, letterSpacing: -0.2 },
  headerSubtitle: { fontFamily: 'Nunito_600SemiBold', fontSize: 12, color: colors.muted, marginTop: 1 },
  callBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.sage, borderWidth: 1.5, borderColor: colors.sageBorder, alignItems: 'center', justifyContent: 'center' },
  shieldBtn: { padding: 4 },
  listContent: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, gap: 10 },
  systemPill: {
    alignSelf: 'center',
    backgroundColor: colors.sage,
    borderWidth: 1.5,
    borderColor: colors.sageBorder,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 10,
    maxWidth: '85%',
  },
  systemPillText: { fontFamily: 'Nunito_700Bold', fontSize: 12.5, color: colors.green, textAlign: 'center', lineHeight: 18 },
  bubbleRow: { maxWidth: '78%' },
  bubbleRowSelf: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  bubbleRowOther: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  bubbleSelf: { backgroundColor: colors.green, borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.line, borderBottomLeftRadius: 4 },
  bubbleText: { fontFamily: 'Nunito_600SemiBold', fontSize: 14.5, lineHeight: 20 },
  bubbleTextSelf: { color: colors.paper },
  bubbleTextOther: { color: colors.ink },
  bubbleTime: { fontFamily: 'Nunito_700Bold', fontSize: 10.5, color: colors.mutedLight, marginTop: 3, marginHorizontal: 4 },
  bubbleTimeSelf: {},
  bubbleTimeOther: {},
  typingBubble: { flexDirection: 'row', gap: 4, alignItems: 'center', paddingVertical: 13 },
  typingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.mutedLight },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1.5,
    borderTopColor: colors.lineLight,
    backgroundColor: colors.paper,
  },
  input: {
    flex: 1,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 14.5,
    color: colors.ink,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 100,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: colors.line },
});

export default ChatScreen;
