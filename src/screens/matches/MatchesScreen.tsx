// MatchesScreen — "N people matched" header is skipped per the design (that
// copy is actually Likes' header; Matches just gets a plain title), a
// horizontal "new matches" avatar row (yellow-ringed, no thread yet), a
// divider, then the conversation-threads list. Matches SoulMate.dc.html's
// `isMatches` screen.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { colors } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useNewMatches, useConversationThreads } from '@/hooks/useMatches';
import { ConversationThread, NewMatch } from '@/types';

function formatThreadTime(iso: string | null): string {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString();
}

export const MatchesScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const currentUserId = useAuthStore((s) => s.session?.user?.id);

  const { newMatches, isLoading: loadingNew } = useNewMatches(currentUserId);
  const { threads, isLoading: loadingThreads } = useConversationThreads(currentUserId);

  const openChat = (params: { conversationId: string; matchId: string; otherUserId: string; otherName: string; otherPhotoUrl: string | null }) => {
    navigation.navigate('Chat', params);
  };

  const isLoading = loadingNew || loadingThreads;

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Matches</Text>

      {isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" color={colors.green} />
        </View>
      ) : newMatches.length === 0 && threads.length === 0 ? (
        <View style={styles.centerFill}>
          <Text style={styles.emptyTitle}>No matches yet</Text>
          <Text style={styles.emptySubtitle}>Keep swiping on Discover — mutual likes show up here instantly.</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
          {newMatches.length > 0 && (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.newMatchesRow}>
                {newMatches.map((m: NewMatch) => (
                  <TouchableOpacity
                    key={m.matchId}
                    style={styles.newMatchItem}
                    activeOpacity={0.85}
                    onPress={() => openChat({ conversationId: m.conversationId, matchId: m.matchId, otherUserId: m.userId, otherName: m.name, otherPhotoUrl: m.photoUrl })}
                  >
                    <View style={styles.newMatchAvatar}>
                      <Image source={{ uri: m.photoUrl || undefined }} style={StyleSheet.absoluteFill} contentFit="cover" />
                    </View>
                    <Text style={styles.newMatchName} numberOfLines={1}>{m.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <View style={styles.divider} />
            </>
          )}

          {threads.map((t: ConversationThread) => (
            <TouchableOpacity
              key={t.id}
              style={styles.threadRow}
              activeOpacity={0.85}
              onPress={() => openChat({ conversationId: t.id, matchId: t.matchId, otherUserId: t.otherUserId, otherName: t.otherName, otherPhotoUrl: t.otherPhotoUrl })}
            >
              <View style={styles.threadAvatar}>
                <Image source={{ uri: t.otherPhotoUrl || undefined }} style={StyleSheet.absoluteFill} contentFit="cover" />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.threadName} numberOfLines={1}>{t.otherName}</Text>
                <Text style={styles.threadLast} numberOfLines={1}>{t.lastMessage}</Text>
              </View>
              <View style={styles.threadMeta}>
                <Text style={styles.threadTime}>{formatThreadTime(t.lastMessageAt)}</Text>
                {t.unreadCount > 0 && (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadText}>{t.unreadCount}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper, paddingTop: 6 },
  title: { fontFamily: 'Nunito_900Black', fontSize: 26, letterSpacing: -0.5, color: colors.ink, marginHorizontal: 20, marginBottom: 14 },
  centerFill: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyTitle: { fontFamily: 'Nunito_900Black', fontSize: 19, color: colors.ink, textAlign: 'center' },
  emptySubtitle: { fontFamily: 'Nunito_600SemiBold', fontSize: 13.5, color: colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  newMatchesRow: { gap: 14, paddingHorizontal: 20, paddingBottom: 16 },
  newMatchItem: { alignItems: 'center', gap: 6, width: 70 },
  newMatchAvatar: { width: 70, height: 70, borderRadius: 35, overflow: 'hidden', borderWidth: 3, borderColor: colors.yellow, backgroundColor: '#DCD6C6' },
  newMatchName: { fontFamily: 'Nunito_800ExtraBold', fontSize: 11.5, color: colors.ink },
  divider: { height: 1.5, backgroundColor: '#E9E4D7', marginHorizontal: 20, marginBottom: 6 },
  threadRow: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 20, paddingVertical: 13, borderBottomWidth: 1.5, borderBottomColor: colors.lineLight },
  threadAvatar: { width: 56, height: 56, borderRadius: 28, overflow: 'hidden', borderWidth: 2, borderColor: colors.line, backgroundColor: '#DCD6C6' },
  threadName: { fontFamily: 'Nunito_900Black', fontSize: 15.5, letterSpacing: -0.2, color: colors.ink },
  threadLast: { fontFamily: 'Nunito_600SemiBold', fontSize: 13, color: colors.muted, marginTop: 2 },
  threadMeta: { alignItems: 'flex-end', gap: 5 },
  threadTime: { fontFamily: 'Nunito_700Bold', fontSize: 11, color: colors.mutedLight },
  unreadBadge: { backgroundColor: colors.green, minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  unreadText: { fontFamily: 'Nunito_900Black', fontSize: 10.5, color: colors.paper },
});

export default MatchesScreen;
