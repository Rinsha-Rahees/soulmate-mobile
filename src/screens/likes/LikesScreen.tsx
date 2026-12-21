// LikesScreen — "N people liked you": a 2-column grid of people who liked
// the current user, newest first, with their compliment note surfaced right
// on the card when they left one. Tapping a card fetches that person's full
// profile and pushes ProfileDetail (the same DetailScreen Discover uses),
// so liking back there completes the match and pushing "pass" dismisses
// them — either way they drop off this list (see useCreateSwipe's
// invalidation of the `likesReceived` query). Matches SoulMate.dc.html's
// `isLikes` screen; the design's per-card match-percent badge is left out
// because there's no real compatibility score behind it yet (matches.
// compatibility_score is always null — see schema.sql) and this app
// doesn't show numbers it can't back with real data.
import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, FlatList } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { colors } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useLikesReceived } from '@/hooks/useLikes';
import { getProfile } from '@/api/profiles.api';
import { LikeReceived } from '@/types';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';

export const LikesScreen: React.FC = () => {
  const { isDesktop, isTablet, contentWidth } = useResponsiveLayout();
  const availableWidth = Math.min(contentWidth, 1200);
  const padding = isDesktop ? 32 : 20;
  const columns = isDesktop ? Math.max(2, Math.min(4, Math.floor((availableWidth - padding * 2 + 12) / 230))) : isTablet ? 3 : 2;
  const cardWidth = Math.floor((availableWidth - padding * 2 - (columns - 1) * 12) / columns);
  const navigation = useNavigation<any>();
  const currentUserId = useAuthStore((s) => s.session?.user?.id);
  const { likes, isLoading } = useLikesReceived(currentUserId);
  const [openingId, setOpeningId] = useState<string | null>(null);

  const notesCount = likes.filter((l) => !!l.note).length;

  const handleOpen = useCallback(
    async (like: LikeReceived) => {
      if (openingId) return;
      setOpeningId(like.userId);
      const res = await getProfile(like.userId);
      setOpeningId(null);
      if (res.success && res.data) {
        navigation.navigate('ProfileDetail', { profile: res.data });
      }
    },
    [navigation, openingId]
  );

  return (
    <View style={[styles.root, isDesktop && styles.desktopRoot]}>
      {isDesktop && <Text style={styles.desktopTitle}>Likes</Text>}
      {isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" color={colors.green} />
        </View>
      ) : likes.length === 0 ? (
        <View style={styles.centerFill}>
          <Text style={styles.emptyTitle}>No likes yet</Text>
          <Text style={styles.emptySubtitle}>Keep your profile sharp — people who like you show up here.</Text>
        </View>
      ) : (
        <FlatList
          key={columns}
          data={likes}
          keyExtractor={(l) => l.swipeId}
          numColumns={columns}
          showsVerticalScrollIndicator={false}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[styles.listContent, (isDesktop || isTablet) && { width: '100%', maxWidth: 1200, paddingHorizontal: padding, alignSelf: 'center' }]}
          ListHeaderComponent={
            <View style={styles.header}>
              <Text style={styles.title}>{likes.length} {likes.length === 1 ? 'person' : 'people'} liked you</Text>
              <Text style={styles.subtitle}>
                {notesCount > 0
                  ? `${notesCount} of them left a compliment. Those are worth reading first.`
                  : 'Tap a card to see their full profile.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, (isDesktop || isTablet) ? { width: cardWidth, flexBasis: cardWidth, flexShrink: 0 } : styles.mobileCard]}
              activeOpacity={0.85}
              onPress={() => handleOpen(item)}
              disabled={!!openingId}
              accessibilityRole="button"
              accessibilityLabel={`View like from ${item.name}`}
            >
              <View style={styles.photoWrap}>
                <Image source={{ uri: item.photoUrl || undefined }} style={StyleSheet.absoluteFill} contentFit="cover" />
                {openingId === item.userId && (
                  <View style={styles.photoLoading}>
                    <ActivityIndicator size="small" color={colors.paper} />
                  </View>
                )}
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.cardName} numberOfLines={1}>{item.name}, {item.age}</Text>
                <Text style={styles.cardBelief} numberOfLines={1}>{item.belief}</Text>
                {!!item.note && (
                  <View style={styles.noteBox}>
                    <Text style={styles.noteText} numberOfLines={4}>{item.note}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper, paddingTop: 6 },
  desktopRoot: { paddingTop: 0 },
  desktopTitle: { fontFamily: 'Nunito_900Black', fontSize: 30, color: colors.ink, letterSpacing: -0.6, paddingHorizontal: 32, paddingVertical: 23, borderBottomWidth: 1, borderBottomColor: colors.line },
  centerFill: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyTitle: { fontFamily: 'Nunito_900Black', fontSize: 19, color: colors.ink, textAlign: 'center' },
  emptySubtitle: { fontFamily: 'Nunito_600SemiBold', fontSize: 13.5, color: colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  listContent: { paddingHorizontal: 20, paddingBottom: 24 },
  header: { marginBottom: 4 },
  title: { fontFamily: 'Nunito_900Black', fontSize: 26, letterSpacing: -0.5, color: colors.ink, marginTop: 6, marginBottom: 4 },
  subtitle: { fontFamily: 'Nunito_600SemiBold', fontSize: 13.5, color: colors.muted, marginBottom: 16 },
  row: { gap: 12 },
  card: {
    borderWidth: 2, borderColor: colors.line, borderRadius: 20,
    backgroundColor: colors.white, overflow: 'hidden', marginBottom: 12,
  },
  mobileCard: { flex: 1, maxWidth: '48.5%' },
  photoWrap: { aspectRatio: 1, backgroundColor: '#DCD6C6', position: 'relative' },
  photoLoading: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(16,15,9,.35)', alignItems: 'center', justifyContent: 'center',
  },
  cardBody: { padding: 11 },
  cardName: { fontFamily: 'Nunito_900Black', fontSize: 14.5, letterSpacing: -0.2, color: colors.ink },
  cardBelief: { fontFamily: 'Nunito_700Bold', fontSize: 11.5, color: colors.green, marginTop: 2 },
  noteBox: { marginTop: 8, padding: 9, borderRadius: 12, backgroundColor: colors.sage },
  noteText: { fontFamily: 'Nunito_600SemiBold', fontSize: 11.5, lineHeight: 16, color: colors.ink },
});

export default LikesScreen;
