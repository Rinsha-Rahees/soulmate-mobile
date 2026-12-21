// DiscoverScreen — Home tab. Header (logo + Stack/Feed segmented toggle +
// filter icon) then either the swipe stack (SwipeCard + SwipeActionBar) or
// the scroll Feed, wired to useDiscoveryQueue + useCreateSwipe, with the
// ComplimentSheet and MatchCelebration overlays. Matches SoulMate.dc.html's
// `isDiscover` / `isStack` / `isFeed` screen exactly.
import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Svg, { Rect, Path, Line } from 'react-native-svg';
import { colors, radius } from '@/theme';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { cmToFt } from '@/data/referenceData';
import { Button } from '@/components/common/Button';
import { BrandMark } from '@/components/common/BrandMark';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { useDiscoveryQueue } from '@/hooks/useDiscoveryQueue';
import { useCreateSwipe } from '@/hooks/useSwipes';
import { SwipeCard } from '@/components/discovery/SwipeCard';
import { SwipeActionBar } from '@/components/discovery/SwipeActionBar';
import { FeedView } from '@/components/discovery/FeedView';
import { ComplimentSheet } from '@/components/discovery/ComplimentSheet';
import { MatchCelebration } from '@/components/discovery/MatchCelebration';
import { FilterSheet } from '@/components/discovery/FilterSheet';
import { useFilterStore, hasActiveFilters } from '@/store/filterStore';
import { UserProfile, ComplimentHighlightType } from '@/types';

type ViewMode = 'stack' | 'feed';

export const DiscoverScreen: React.FC = () => {
  const { isDesktop, isWide, isTablet } = useResponsiveLayout();
  const navigation = useNavigation<any>();
  const currentUserId = useAuthStore((s) => s.session?.user?.id);
  const [viewMode, setViewMode] = useState<ViewMode>('stack');
  // user_ids already liked/passed this session (shared with the detail
  // screen via uiStore). The server query also excludes swiped profiles, but
  // its result is cached and refetches after the fact — this hides a profile
  // the instant it's swiped, so it can never flash back while the list refreshes.
  const seenIds = useUIStore((s) => s.swipedUserIds);
  const markSwiped = useUIStore((s) => s.markSwiped);
  const [swipeError, setSwipeError] = useState('');
  const [matchedConversationId, setMatchedConversationId] = useState<string | null>(null);
  const [matchedMatchId, setMatchedMatchId] = useState<string | null>(null);

  const { queue, isLoading } = useDiscoveryQueue(currentUserId);
  const { mutate: createSwipe } = useCreateSwipe();

  const isComplimentSheetOpen = useUIStore((s) => s.isComplimentSheetOpen);
  const openComplimentSheet = useUIStore((s) => s.openComplimentSheet);
  const closeComplimentSheet = useUIStore((s) => s.closeComplimentSheet);
  const matchCelebrationFor = useUIStore((s) => s.matchCelebrationFor);
  const showMatchCelebration = useUIStore((s) => s.showMatchCelebration);
  const dismissMatchCelebration = useUIStore((s) => s.dismissMatchCelebration);
  const isFilterSheetOpen = useUIStore((s) => s.isFilterSheetOpen);
  const closeFilterSheet = useUIStore((s) => s.closeFilterSheet);
  const activeFilters = useFilterStore((s) => hasActiveFilters(s.filters));

  const current: UserProfile | undefined = useMemo(
    () => queue.find((p) => !seenIds[p.userId]),
    [queue, seenIds]
  );
  // Kept as state (not looked up in `queue`): the swipe invalidates the
  // discovery query, and the refetched list no longer contains the person
  // you just matched with — the celebration would lose its profile mid-show.
  const [matchedProfile, setMatchedProfile] = useState<UserProfile | null>(null);

  const swipe = useCallback(
    (profile: UserProfile, action: 'like' | 'pass', compliment?: { note: string; type: ComplimentHighlightType; ref: string }) => {
      if (!currentUserId) return;
      setSwipeError('');
      createSwipe(
        {
          swiperId: currentUserId,
          swipedId: profile.userId,
          action,
          complimentNote: compliment?.note,
          complimentHighlightType: compliment?.type,
          complimentHighlightRef: compliment?.ref,
        },
        {
          onSuccess: (result) => {
            if (result.matched) {
              setMatchedConversationId(result.conversationId);
              setMatchedMatchId(result.matchId);
              setMatchedProfile(profile);
              showMatchCelebration(profile.userId);
            }
            // Hide only once the swipe is saved — if it failed, the card
            // stays put and the error below tells the user why.
            markSwiped(profile.userId);
          },
          onError: (e) => setSwipeError(e instanceof Error ? e.message : 'Could not save that. Try again.'),
        }
      );
    },
    [currentUserId, createSwipe, showMatchCelebration, markSwiped]
  );

  const handlePass = useCallback(() => {
    if (!current) return;
    swipe(current, 'pass');
  }, [current, swipe]);

  const handleLike = useCallback(() => {
    if (!current) return;
    swipe(current, 'like');
  }, [current, swipe]);

  const handleComplimentSend = useCallback(
    (note: string, highlightType: ComplimentHighlightType, highlightRef: string) => {
      if (!current) return;
      closeComplimentSheet();
      swipe(current, 'like', { note, type: highlightType, ref: highlightRef });
    },
    [current, closeComplimentSheet, swipe]
  );

  const handleSeeFullProfile = useCallback(
    (profile: UserProfile) => {
      navigation.navigate('ProfileDetail', { profile });
    },
    [navigation]
  );

  const handleSendMessage = useCallback(() => {
    const target = matchedProfile;
    const conversationId = matchedConversationId;
    const matchId = matchedMatchId;
    dismissMatchCelebration();
    if (!target || !conversationId) return;
    navigation.navigate('MatchesTab', {
      screen: 'Chat',
      params: {
        conversationId,
        matchId,
        otherUserId: target.userId,
        otherName: target.name,
        otherPhotoUrl: target.photos[0]?.url || null,
      },
    });
  }, [matchedProfile, matchedConversationId, matchedMatchId, dismissMatchCelebration, navigation]);

  const handleKeepSwiping = useCallback(() => {
    dismissMatchCelebration();
  }, [dismissMatchCelebration]);

  const handleCloseFilterSheet = useCallback(() => {
    closeFilterSheet();
  }, [closeFilterSheet]);

  return (
    <View style={styles.root}>
      <View style={[styles.header, isDesktop && styles.desktopHeader]}>
        {isDesktop ? (
          <Text style={[styles.logo, styles.desktopTitle]}>Discover</Text>
        ) : (
          <View style={styles.brandLogo}>
            <BrandMark size={30} />
            <Text style={[styles.logo, styles.mobileBrandName]} numberOfLines={1} adjustsFontSizeToFit>Godless Duo</Text>
          </View>
        )}
        <View style={styles.segment}>
          <TouchableOpacity
            style={[styles.segmentBtn, isDesktop && styles.desktopSegmentBtn, viewMode === 'stack' && styles.segmentBtnActive]}
            onPress={() => setViewMode('stack')}
            activeOpacity={0.85}
            accessibilityLabel="Card view"
            accessibilityRole="button"
          >
            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke={viewMode === 'stack' ? colors.paper : colors.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Rect x={5} y={3} width={14} height={15} rx={3} />
              <Path d="M8 21h8" />
            </Svg>
            {isDesktop && <Text style={[styles.segmentLabel, viewMode === 'stack' && styles.segmentLabelActive]}>Cards</Text>}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segmentBtn, isDesktop && styles.desktopSegmentBtn, viewMode === 'feed' && styles.segmentBtnActive]}
            onPress={() => setViewMode('feed')}
            activeOpacity={0.85}
            accessibilityLabel="Feed view"
            accessibilityRole="button"
          >
            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke={viewMode === 'feed' ? colors.paper : colors.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Rect x={4} y={3} width={16} height={7} rx={2} />
              <Rect x={4} y={14} width={16} height={7} rx={2} />
            </Svg>
            {isDesktop && <Text style={[styles.segmentLabel, viewMode === 'feed' && styles.segmentLabelActive]}>Feed</Text>}
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={[styles.filterBtn, isDesktop && styles.desktopFilterBtn]} onPress={() => useUIStore.getState().openFilterSheet()} activeOpacity={0.85} accessibilityLabel="Filters" accessibilityRole="button">
          <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round">
            <Line x1={4} y1={7} x2={20} y2={7} />
            <Line x1={7} y1={12} x2={17} y2={12} />
            <Line x1={10} y1={17} x2={14} y2={17} />
          </Svg>
          {isDesktop && <Text style={styles.filterLabel}>Filters</Text>}
          {activeFilters && <View style={styles.filterDot} />}
        </TouchableOpacity>
      </View>

      {!!swipeError && (
        <TouchableOpacity style={styles.errorBanner} onPress={() => setSwipeError('')} activeOpacity={0.9}>
          <Text style={styles.errorBannerText}>{swipeError} Tap to dismiss.</Text>
        </TouchableOpacity>
      )}

      {isLoading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" color={colors.green} />
        </View>
      ) : !current ? (
        <View style={styles.centerFill}>
          <Text style={styles.emptyTitle}>That's everyone for now</Text>
          <Text style={styles.emptySubtitle}>Check back later, or widen your filters to see more people.</Text>
        </View>
      ) : viewMode === 'stack' ? (
        <View style={[styles.stackWrap, (isDesktop || isTablet) && styles.wideStack, isWide && styles.desktopStack]}>
          <View style={[styles.cardColumn, (isDesktop || isTablet) && styles.wideCardColumn, isWide && styles.desktopCardColumn]}>
            <View style={styles.cardArea}>
              <View style={styles.cardShadow} />
              <SwipeCard
                key={current.userId}
                profile={current}
                onSwiped={(direction) => swipe(current, direction)}
                onSeeFullProfile={() => handleSeeFullProfile(current)}
              />
            </View>
            <View style={styles.actionBarWrap}>
              <SwipeActionBar onPass={handlePass} onCompliment={openComplimentSheet} onLike={handleLike} />
            </View>
          </View>
          {isWide && (
            <ScrollView style={styles.desktopSummary} contentContainerStyle={styles.desktopSummaryContent} showsVerticalScrollIndicator={false}>
              <Text style={styles.summaryName}>{current.name}, {current.age}</Text>
              <Text style={styles.summaryMeta}>{[current.city, current.country, cmToFt(current.heightCm)].filter(Boolean).join(' · ')}</Text>
              <Text style={styles.beliefPill}>{current.belief}</Text>
              {!!current.bio && (
                <View style={styles.summarySection}>
                  <Text style={styles.summaryHeading}>About {current.name}</Text>
                  <Text style={styles.summaryBody}>{current.bio}</Text>
                </View>
              )}
              {current.interests.length > 0 && (
                <View style={styles.summarySection}>
                  <Text style={styles.summaryHeading}>Interests</Text>
                  <View style={styles.summaryChips}>
                    {current.interests.map((interest) => <Text key={interest} style={styles.summaryChip}>{interest}</Text>)}
                  </View>
                </View>
              )}
              {current.relationshipGoals.length > 0 && (
                <View style={styles.summarySection}>
                  <Text style={styles.summaryHeading}>Looking for</Text>
                  <View style={styles.summaryChips}>
                    {current.relationshipGoals.map((goal) => <Text key={goal} style={styles.summaryChip}>{goal}</Text>)}
                  </View>
                </View>
              )}
              <Button label="See full profile" variant="outline" onPress={() => handleSeeFullProfile(current)} fullWidth />
            </ScrollView>
          )}
        </View>
      ) : (
        <FeedView
          profile={current}
          onSeeFullProfile={() => handleSeeFullProfile(current)}
          onCompliment={openComplimentSheet}
          onLike={handleLike}
          onPass={handlePass}
        />
      )}

      <ComplimentSheet
        visible={isComplimentSheetOpen}
        profile={current || null}
        onClose={closeComplimentSheet}
        onSend={handleComplimentSend}
      />

      {matchedProfile && matchCelebrationFor && (
        <MatchCelebration profile={matchedProfile} onSendMessage={handleSendMessage} onKeepSwiping={handleKeepSwiping} />
      )}

      <FilterSheet visible={isFilterSheetOpen} onClose={handleCloseFilterSheet} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 8,
  },
  logo: { fontFamily: 'Nunito_900Black', fontSize: 21, letterSpacing: -0.6, color: colors.green, marginRight: 'auto', flexShrink: 1 },
  brandLogo: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  mobileBrandName: { fontSize: 19, marginRight: 0 },
  desktopHeader: { paddingHorizontal: 32, paddingTop: 26, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: colors.line },
  desktopTitle: { fontSize: 30, color: colors.ink, flexShrink: 1 },
  desktopSegmentBtn: { flexDirection: 'row', width: 'auto', paddingHorizontal: 14, height: 34, gap: 7 },
  segmentLabel: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: colors.ink },
  segmentLabelActive: { color: colors.paper },
  desktopFilterBtn: { width: 'auto', height: 40, flexDirection: 'row', paddingHorizontal: 14, gap: 8 },
  filterLabel: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: colors.ink },
  segment: { flexDirection: 'row', backgroundColor: '#EFEBE0', borderRadius: radius.pill, padding: 3, gap: 2 },
  segmentBtn: { width: 34, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  segmentBtnActive: { backgroundColor: colors.ink },
  filterBtn: {
    width: 38, height: 38, borderRadius: 19,
    borderWidth: 1.5, borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
  },
  filterDot: {
    position: 'absolute', top: 6, right: 6,
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: colors.yellow, borderWidth: 1.5, borderColor: colors.ink,
  },
  errorBanner: { marginHorizontal: 20, marginBottom: 8, backgroundColor: colors.error, borderRadius: 14, padding: 12 },
  errorBannerText: { fontFamily: 'Nunito_700Bold', fontSize: 12.5, color: colors.white, textAlign: 'center' },
  stackWrap: { flex: 1, paddingHorizontal: 20 },
  cardColumn: { flex: 1, minWidth: 0 },
  wideStack: { width: '100%', maxWidth: 1120, alignSelf: 'center', paddingHorizontal: 26, paddingTop: 18 },
  wideCardColumn: { width: '100%', maxWidth: 510, alignSelf: 'center' },
  desktopStack: { flexDirection: 'row', alignItems: 'stretch', gap: 28, paddingTop: 24, paddingBottom: 20 },
  desktopCardColumn: { flex: 1, alignSelf: 'stretch' },
  desktopSummary: { flex: 1, minWidth: 0, alignSelf: 'stretch', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 24, marginBottom: 20 },
  desktopSummaryContent: { padding: 24, gap: 14 },
  summaryName: { fontFamily: 'Nunito_900Black', fontSize: 29, color: colors.ink, letterSpacing: -0.6 },
  summaryMeta: { fontFamily: 'Nunito_600SemiBold', fontSize: 14, color: colors.muted, marginTop: -8 },
  beliefPill: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: colors.paper, backgroundColor: colors.green, borderRadius: 20, paddingHorizontal: 13, paddingVertical: 7, alignSelf: 'flex-start', overflow: 'hidden' },
  summarySection: { gap: 9, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 17 },
  summaryHeading: { fontFamily: 'Nunito_900Black', fontSize: 17, color: colors.ink },
  summaryBody: { fontFamily: 'Nunito_600SemiBold', fontSize: 15, lineHeight: 23, color: colors.muted },
  summaryChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  summaryChip: { fontFamily: 'Nunito_700Bold', fontSize: 13, backgroundColor: colors.sage, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, overflow: 'hidden', color: colors.deepGreen },
  cardArea: { flex: 1, position: 'relative' },
  cardShadow: {
    position: 'absolute',
    left: 10, right: 10, top: 14, bottom: -6,
    borderRadius: 26,
    backgroundColor: '#EFEBE0',
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  actionBarWrap: { paddingVertical: 16 },
  centerFill: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyTitle: { fontFamily: 'Nunito_900Black', fontSize: 21, color: colors.ink, textAlign: 'center' },
  emptySubtitle: { fontFamily: 'Nunito_600SemiBold', fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 20 },
});

export default DiscoverScreen;
