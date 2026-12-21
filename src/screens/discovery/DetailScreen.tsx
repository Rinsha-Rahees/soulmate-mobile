// DetailScreen — "See full profile": hero photo w/ back button, belief +
// match badges, About, a mid photo, prompt cards, interests, another photo,
// "The details" facts table, block/report button, and a floating
// Pass/Compliment/Like bar. Matches SoulMate.dc.html's `isDetail` screen.
import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import Svg, { Polyline, Path } from 'react-native-svg';
import { colors, radius } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { useCreateSwipe } from '@/hooks/useSwipes';
import { useBlockUser, useReportUser } from '@/hooks/useSafety';
import { ReportReason } from '@/api/safety.api';
import { ComplimentSheet } from '@/components/discovery/ComplimentSheet';
import { MatchCelebration } from '@/components/discovery/MatchCelebration';
import { BlockReportSheet } from '@/components/safety/BlockReportSheet';
import { cmToFt } from '@/data/referenceData';
import { UserProfile, ComplimentHighlightType } from '@/types';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';

type DetailRouteParams = { ProfileDetail: { profile: UserProfile } };

interface DetailScreenProps {
  /** Supplied when embedded (Profile preview); otherwise read from the route. */
  profile?: UserProfile;
  /** Preview mode: read-only — no like/pass/compliment, no block/report. */
  preview?: boolean;
  onBack?: () => void;
}

export const DetailScreen: React.FC<DetailScreenProps> = ({ profile: profileProp, preview = false, onBack }) => {
  const { isDesktop, isTablet, contentWidth, width } = useResponsiveLayout();
  const splitProfile = isDesktop && (preview ? width : contentWidth) >= 780;
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<DetailRouteParams, 'ProfileDetail'>>();
  const profile = (profileProp ?? route.params?.profile) as UserProfile;

  const currentUserId = useAuthStore((s) => s.session?.user?.id);
  const { mutate: createSwipe } = useCreateSwipe();
  const { mutate: blockUser } = useBlockUser();
  const { mutate: reportUser } = useReportUser();
  const [matchedConversationId, setMatchedConversationId] = useState<string | null>(null);
  const [matchedMatchId, setMatchedMatchId] = useState<string | null>(null);
  const [isSafetySheetOpen, setSafetySheetOpen] = useState(false);
  const [swipeError, setSwipeError] = useState('');

  const isComplimentSheetOpen = useUIStore((s) => s.isComplimentSheetOpen);
  const openComplimentSheet = useUIStore((s) => s.openComplimentSheet);
  const closeComplimentSheet = useUIStore((s) => s.closeComplimentSheet);
  const matchCelebrationFor = useUIStore((s) => s.matchCelebrationFor);
  const showMatchCelebration = useUIStore((s) => s.showMatchCelebration);
  const dismissMatchCelebration = useUIStore((s) => s.dismissMatchCelebration);
  const markSwiped = useUIStore((s) => s.markSwiped);

  const swipe = useCallback(
    (action: 'like' | 'pass', compliment?: { note: string; type: ComplimentHighlightType; ref: string }) => {
      if (!currentUserId) {
        navigation.goBack();
        return;
      }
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
            markSwiped(profile.userId);
            if (result.matched) {
              setMatchedConversationId(result.conversationId);
              setMatchedMatchId(result.matchId);
              showMatchCelebration(profile.userId);
            } else {
              navigation.goBack();
            }
          },
          onError: (e) => setSwipeError(e instanceof Error ? e.message : 'Could not save that. Try again.'),
        }
      );
    },
    [currentUserId, createSwipe, navigation, profile.userId, showMatchCelebration, markSwiped]
  );

  const handleDetailPass = () => swipe('pass');
  const handleDetailLike = () => swipe('like');
  const handleComplimentSend = (note: string, highlightType: ComplimentHighlightType, highlightRef: string) => {
    closeComplimentSheet();
    swipe('like', { note, type: highlightType, ref: highlightRef });
  };
  const handleSendMessage = () => {
    const conversationId = matchedConversationId;
    const matchId = matchedMatchId;
    dismissMatchCelebration();
    navigation.goBack();
    if (!conversationId) return;
    navigation.navigate('MatchesTab', {
      screen: 'Chat',
      params: {
        conversationId,
        matchId,
        otherUserId: profile.userId,
        otherName: profile.name,
        otherPhotoUrl: profile.photos[0]?.url || null,
      },
    });
  };
  const handleKeepSwiping = () => {
    dismissMatchCelebration();
    navigation.goBack();
  };

  const [didBlock, setDidBlock] = useState(false);
  const handleBlock = () => {
    if (currentUserId) blockUser({ blockerId: currentUserId, blockedId: profile.userId });
    setDidBlock(true);
  };
  const handleReportReason = (reason: ReportReason) => {
    if (currentUserId) reportUser({ reporterId: currentUserId, reportedId: profile.userId, reason });
  };
  const handleSafetySheetClose = () => {
    setSafetySheetOpen(false);
    if (didBlock) navigation.goBack();
  };

  const heroPhoto = profile.photos[0]?.url;
  const midPhoto = profile.photos[1]?.url;
  const lowerPhoto = profile.photos[2]?.url;

  const facts = (
    [
      ['Family beliefs', profile.familyBelief],
      ['Height', `${cmToFt(profile.heightCm)} · ${profile.heightCm} cm`],
      ['Education', profile.education],
      ['Politics', profile.politicalView],
      ['Marital status', profile.maritalStatus],
      ['Kids', profile.haveKids],
      ['Exercise', profile.exercise],
      ['Drink', profile.drink],
      ['Smoke', profile.smoke],
      ['Languages', [profile.motherTongue, ...(profile.languages || [])].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ')],
      ['Relationship type', profile.relationshipType],
      ['Work', profile.work],
    ] as [string, string | null | undefined][]
  ).filter(([, v]) => !!v) as [string, string][];

  return (
    <View style={styles.root}>
      {!!swipeError && (
        <TouchableOpacity style={styles.errorBanner} onPress={() => setSwipeError('')} activeOpacity={0.9}>
          <Text style={styles.errorBannerText}>{swipeError} Tap to dismiss.</Text>
        </TouchableOpacity>
      )}
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.scrollContent, (isDesktop || isTablet) && styles.wideContent, splitProfile && styles.desktopContent]} showsVerticalScrollIndicator={false}>
        <View style={splitProfile ? styles.desktopColumns : undefined}>
        <View style={[styles.hero, (isDesktop || isTablet) && styles.wideHero, splitProfile && styles.desktopHero]}>
          <Image source={{ uri: heroPhoto }} style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient colors={['rgba(16,15,9,.86)', 'rgba(16,15,9,0)']} start={{ x: 0, y: 1 }} end={{ x: 0, y: 0.46 }} style={StyleSheet.absoluteFill} />
          <TouchableOpacity style={styles.backBtn} onPress={() => (onBack ? onBack() : navigation.goBack())} activeOpacity={0.85}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
              <Polyline points="15 5 8 12 15 19" />
            </Svg>
          </TouchableOpacity>
          <View style={styles.heroText} pointerEvents="none">
            <View style={styles.heroNameRow}>
              <Text style={styles.heroName}>{profile.name}, {profile.age}</Text>
              {profile.verified && (
                <Svg width={18} height={18} viewBox="0 0 24 24" fill={colors.yellow}>
                  <Polyline points="17 9 10.5 15.5 7 12" stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" fill="none" />
                </Svg>
              )}
            </View>
            <Text style={styles.heroMeta}>{profile.city}{typeof profile.distanceKm === 'number' ? ` · ${profile.distanceKm} km away` : ''}</Text>
          </View>
        </View>

        <View style={splitProfile ? styles.desktopDetails : undefined}>
        <View style={styles.badgeRow}>
          <View style={styles.beliefBadge}>
            <Text style={styles.beliefText}>{profile.belief}</Text>
          </View>
          {typeof profile.matchPercent === 'number' && (
            <View style={styles.matchBadge}>
              <Text style={styles.matchText}>{profile.matchPercent}% aligned</Text>
            </View>
          )}
        </View>

        {!!profile.bio && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>About</Text>
            <Text style={styles.bio}>{profile.bio}</Text>
          </View>
        )}

        {!!midPhoto && (
          <View style={styles.section}>
            <View style={styles.midPhotoWrap}>
              <Image source={{ uri: midPhoto }} style={StyleSheet.absoluteFill} contentFit="cover" />
            </View>
          </View>
        )}

        {(profile.prompts || []).map((pr, i) => (
          <View key={i} style={styles.promptCard}>
            <Text style={styles.promptQ}>{pr.question}</Text>
            <Text style={styles.promptA}>{pr.answer}</Text>
          </View>
        ))}

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Interests</Text>
          <View style={styles.interestsRow}>
            {profile.interests.map((interest) => (
              <View key={interest} style={styles.interestChip}>
                <Text style={styles.interestText}>{interest}</Text>
              </View>
            ))}
          </View>
        </View>

        {!!lowerPhoto && (
          <View style={styles.section}>
            <View style={styles.midPhotoWrap}>
              <Image source={{ uri: lowerPhoto }} style={StyleSheet.absoluteFill} contentFit="cover" />
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>The details</Text>
          <View style={styles.factsCard}>
            {facts.map(([k, v], i) => (
              <View key={k} style={[styles.factRow, i === facts.length - 1 && { borderBottomWidth: 0 }]}>
                <Text style={styles.factKey}>{k}</Text>
                <Text style={styles.factValue}>{v}</Text>
              </View>
            ))}
          </View>
        </View>

        {!preview && (
          <View style={styles.section}>
            <TouchableOpacity style={styles.reportBtn} onPress={() => setSafetySheetOpen(true)} activeOpacity={0.85}>
              <Text style={styles.reportText}>Block or report {profile.name}</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: preview ? 18 : 96 }} />
        </View>
        </View>
      </ScrollView>

      {!preview && (
        <>
      <View style={[styles.floatingBar, isDesktop && styles.desktopFloatingBar]}>
        <TouchableOpacity style={styles.passBtn} onPress={handleDetailPass} activeOpacity={0.85}>
          <Svg width={23} height={23} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={2.8} strokeLinecap="round">
            <Polyline points="6 6 18 18" />
          </Svg>
        </TouchableOpacity>
        <TouchableOpacity style={styles.complimentBtn} onPress={openComplimentSheet} activeOpacity={0.85}>
          <Text style={styles.complimentText}>Compliment</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.likeBtn} onPress={handleDetailLike} activeOpacity={0.85}>
          <Svg width={27} height={27} viewBox="0 0 24 24" fill={colors.ink}>
            <Path d="M12 21s-8-4.8-8-10.4A4.6 4.6 0 0 1 12 7.4 4.6 4.6 0 0 1 20 10.6C20 16.2 12 21 12 21z" />
          </Svg>
        </TouchableOpacity>
      </View>

      <ComplimentSheet
        visible={isComplimentSheetOpen}
        profile={profile}
        onClose={closeComplimentSheet}
        onSend={handleComplimentSend}
      />

      {matchCelebrationFor === profile.userId && (
        <MatchCelebration profile={profile} onSendMessage={handleSendMessage} onKeepSwiping={handleKeepSwiping} />
      )}

      <BlockReportSheet
        visible={isSafetySheetOpen}
        name={profile.name}
        onClose={handleSafetySheetClose}
        onBlock={handleBlock}
        onReport={handleReportReason}
      />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  errorBanner: { position: 'absolute', top: 48, left: 16, right: 16, zIndex: 20, backgroundColor: colors.error, borderRadius: 14, padding: 12 },
  errorBannerText: { fontFamily: 'Nunito_700Bold', fontSize: 12.5, color: colors.white, textAlign: 'center' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 8 },
  hero: { height: 400, position: 'relative', backgroundColor: '#DCD6C6' },
  wideContent: { alignSelf: 'center', width: '100%', maxWidth: 680, paddingTop: 24, paddingHorizontal: 20 },
  desktopContent: { maxWidth: 1120, paddingHorizontal: 30 },
  desktopColumns: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  wideHero: { borderRadius: 24, overflow: 'hidden', height: 460 },
  desktopHero: { width: '43%', maxWidth: 460, height: 550 },
  desktopDetails: { flex: 1, minWidth: 0, backgroundColor: colors.white, borderRadius: 24, borderWidth: 1, borderColor: colors.line, paddingBottom: 16 },
  backBtn: {
    position: 'absolute', top: 12, left: 16,
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(251,248,240,.92)',
    alignItems: 'center', justifyContent: 'center',
  },
  heroText: { position: 'absolute', left: 18, right: 18, bottom: 16 },
  heroNameRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  heroName: { fontFamily: 'Nunito_900Black', fontSize: 30, letterSpacing: -0.7, color: colors.paper },
  heroMeta: { fontFamily: 'Nunito_600SemiBold', fontSize: 13.5, color: colors.paper, opacity: 0.9, marginTop: 4 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20, paddingTop: 16 },
  beliefBadge: { backgroundColor: colors.green, borderRadius: radius.pill, paddingHorizontal: 13, paddingVertical: 7 },
  beliefText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, color: colors.paper },
  matchBadge: { backgroundColor: colors.yellow, borderWidth: 2, borderColor: colors.ink, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  matchText: { fontFamily: 'Nunito_900Black', fontSize: 12, color: colors.ink },
  section: { paddingHorizontal: 20, paddingTop: 18 },
  sectionLabel: { fontFamily: 'Nunito_800ExtraBold', fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.green },
  bio: { fontFamily: 'Nunito_600SemiBold', fontSize: 15, lineHeight: 23, color: colors.ink, marginTop: 8 },
  midPhotoWrap: { height: 220, borderRadius: 20, overflow: 'hidden', borderWidth: 2, borderColor: colors.line, backgroundColor: '#DCD6C6' },
  promptCard: {
    marginHorizontal: 20, marginTop: 16, padding: 17,
    borderRadius: 20, backgroundColor: colors.white, borderWidth: 2, borderColor: colors.line,
  },
  promptQ: { fontFamily: 'Nunito_800ExtraBold', fontSize: 11.5, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.green },
  promptA: { fontFamily: 'Nunito_700Bold', fontSize: 17, lineHeight: 24, color: colors.ink, marginTop: 7 },
  interestsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  interestChip: { backgroundColor: colors.sage, borderRadius: radius.pill, paddingHorizontal: 13, paddingVertical: 8 },
  interestText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: colors.deepGreen },
  factsCard: { borderWidth: 2, borderColor: colors.line, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.white, marginTop: 10 },
  factRow: {
    flexDirection: 'row', justifyContent: 'space-between', gap: 14,
    paddingHorizontal: 15, paddingVertical: 12,
    borderBottomWidth: 1.5, borderBottomColor: colors.lineLight,
  },
  factKey: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, color: colors.muted },
  factValue: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13.5, color: colors.ink, textAlign: 'right', flexShrink: 1 },
  reportBtn: {
    height: 46, borderRadius: 23, borderWidth: 2, borderColor: colors.line,
    alignItems: 'center', justifyContent: 'center',
  },
  reportText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: colors.muted },
  floatingBar: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14,
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14,
    backgroundColor: colors.paper,
  },
  desktopFloatingBar: { borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 10 },
  passBtn: {
    width: 56, height: 56, borderRadius: 28,
    borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
  },
  complimentBtn: {
    height: 52, borderRadius: 26, borderWidth: 2, borderColor: colors.ink,
    backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 18,
  },
  complimentText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13.5, color: colors.paper },
  likeBtn: {
    width: 62, height: 62, borderRadius: 31,
    borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.yellow,
    alignItems: 'center', justifyContent: 'center',
  },
});

export default DetailScreen;
