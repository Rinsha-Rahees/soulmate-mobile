// ProfileScreen — the fuller Profile tab from SoulMate.dc.html's `isProfile`
// screen: avatar + name, a profile-strength meter, a "Get the verified
// badge" CTA (verification itself ships in Phase 3 — this is just the
// entry point, and taps explain that plainly rather than pretending to
// start a flow that doesn't exist yet), belief badge, bio, prompts,
// interests, a photo gallery (every photo, with a visible fallback if one
// fails to load), "Edit profile & answers" (opens EditProfileScreen, preloaded
// via useOnboardingStore.startEditing), and Sign out.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import Svg, { Polyline, Path, Circle } from 'react-native-svg';
import { colors, radius } from '@/theme';
import { Button } from '@/components/common/Button';
import { PublicPageLinks } from '@/components/common/PublicPageLinks';
import { useProfileStore } from '@/store/profileStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useAuth } from '@/hooks/useAuth';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { cmToFt } from '@/data/referenceData';
import { UserProfile, OnboardingDraft } from '@/types';

/** Splits the stored ISO dob back into the onboarding draft's day/month/year strings. */
function dobToDraftParts(dob: string): { dobDay: string; dobMonth: string; dobYear: string } {
  const [year, month, day] = (dob || '').split('-');
  return { dobDay: day || '', dobMonth: month || '', dobYear: year || '' };
}

/** Maps a saved UserProfile back into the onboarding draft shape so editing starts pre-filled. */
function profileToDraft(profile: UserProfile): Partial<OnboardingDraft> {
  return {
    ...dobToDraftParts(profile.dob),
    name: profile.name,
    gender: profile.gender,
    showMe: profile.showMe,
    country: profile.country,
    city: profile.city,
    heightCm: profile.heightCm,
    belief: profile.belief,
    familyBelief: profile.familyBelief || '',
    relationshipGoals: profile.relationshipGoals,
    relationshipType: profile.relationshipType,
    motherTongue: profile.motherTongue,
    languages: profile.languages,
    education: profile.education,
    school: profile.school,
    work: profile.work,
    politicalView: profile.politicalView,
    maritalStatus: profile.maritalStatus,
    haveKids: profile.haveKids,
    kidsPreference: profile.kidsPreference,
    exercise: profile.exercise,
    smoke: profile.smoke,
    drink: profile.drink,
    monthlyIncome: profile.monthlyIncome || '',
    interests: profile.interests,
    bio: profile.bio,
    photos: profile.photos || [],
    agreedRules: profile.agreedRules,
  };
}

const EditIcon = () => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 20h9" />
    <Path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </Svg>
);

const VerifiedBadge = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill={colors.yellow}>
    <Polyline points="17 9 10.5 15.5 7 12" stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" fill="none" />
  </Svg>
);

const ShieldIcon = () => (
  <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6l7-3z" />
  </Svg>
);

/** A gallery tile. If the image can't be loaded, say so (and offer the fix) instead of leaving a blank square. */
const GalleryTile: React.FC<{ url: string; size: number; onOpen: () => void; onFix: () => void }> = ({ url, size, onOpen, onFix }) => {
  const [failed, setFailed] = useState(false);
  return (
    <View style={[styles.photoThumb, { width: size, height: Math.round(size * 1.25) }]}>
      {failed ? (
        <TouchableOpacity style={styles.photoFailed} onPress={onFix} activeOpacity={0.85}>
          <Text style={styles.photoFailedText}>Couldn't load.{'\n'}Tap to replace.</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onOpen} activeOpacity={0.9}>
          <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" onError={() => setFailed(true)} />
        </TouchableOpacity>
      )}
    </View>
  );
};

/** Full-screen, swipeable photo viewer. */
const PhotoViewer: React.FC<{ photos: { url: string; path: string }[]; startIndex: number | null; onClose: () => void }> = ({ photos, startIndex, onClose }) => {
  const { width, height } = useWindowDimensions();
  const { isDesktop } = useResponsiveLayout();
  const scrollRef = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);
  useEffect(() => {
    if (startIndex !== null) setPage(startIndex);
  }, [startIndex]);
  const goTo = (index: number) => {
    if (index < 0 || index >= photos.length) return;
    scrollRef.current?.scrollTo({ x: index * width, animated: true });
    setPage(index);
  };
  return (
    <Modal visible={startIndex !== null} transparent={false} animationType="fade" onRequestClose={onClose}>
      <View style={styles.viewerRoot}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onLayout={() => scrollRef.current?.scrollTo({ x: (startIndex ?? 0) * width, animated: false })}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {photos.map((ph) => (
            <View key={ph.path} style={{ width, height, justifyContent: 'center' }}>
              <Image source={{ uri: ph.url }} style={{ width, height: height * 0.8 }} contentFit="contain" />
            </View>
          ))}
        </ScrollView>
        <Text style={styles.viewerCount}>{Math.min(page, photos.length - 1) + 1} / {photos.length}</Text>
        {isDesktop && photos.length > 1 && (
          <>
            <TouchableOpacity style={[styles.viewerArrow, { left: 24 }, page === 0 && styles.viewerDisabled]} onPress={() => goTo(page - 1)} disabled={page === 0} accessibilityRole="button" accessibilityLabel="Previous photo">
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><Polyline points="15 5 8 12 15 19" /></Svg>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.viewerArrow, { right: 24 }, page === photos.length - 1 && styles.viewerDisabled]} onPress={() => goTo(page + 1)} disabled={page === photos.length - 1} accessibilityRole="button" accessibilityLabel="Next photo">
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><Polyline points="9 5 16 12 9 19" /></Svg>
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity style={styles.viewerClose} onPress={onClose} activeOpacity={0.85}>
          <Text style={styles.viewerCloseText}>Close</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const profile = useProfileStore((s) => s.currentProfile);
  const startEditing = useOnboardingStore((s) => s.startEditing);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [galleryWidth, setGalleryWidth] = useState(0);
  const { isDesktop, isTablet, contentWidth } = useResponsiveLayout();
  const estimatedGalleryWidth = isDesktop ? Math.min(contentWidth * 0.55, 660) : Math.min(contentWidth, isTablet ? 680 : contentWidth) - 40;
  const tileSize = Math.max(48, Math.floor(((galleryWidth || estimatedGalleryWidth) - 16) / 3));
  const { signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
  };

  const handleEdit = useCallback(() => {
    if (!profile) return;
    startEditing(profileToDraft(profile));
    navigation.navigate('EditProfile');
  }, [profile, startEditing, navigation]);

  const handlePreview = useCallback(() => {
    navigation.navigate('ProfilePreview');
  }, [navigation]);

  const handleGetVerified = useCallback(() => {
    navigation.navigate('Verify');
  }, [navigation]);

  if (!profile) {
    return (
      <View style={styles.emptyRoot}>
        <Text style={styles.emptyTitle}>No profile yet</Text>
        <Button label="Sign out" onPress={handleSignOut} variant="outline" size="md" />
      </View>
    );
  }

  const strength = Math.max(0, Math.min(100, profile.profileStrength ?? 0));
  // Defensive: `photos` should always be at least [] (see getProfile's
  // mapRow), but guards here regardless since this screen reads straight
  // from the persisted profileStore cache, not a fresh query.
  const photos = profile.photos || [];
  const sortedPhotos = [...photos].sort((a, b) => a.position - b.position);

  const identity = (
    <>
      <View style={styles.headerRow}>
        <View style={styles.avatarWrap}>
          {sortedPhotos[0]?.url ? (
            <Image source={{ uri: sortedPhotos[0].url }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitial}>{(profile.name || '?').charAt(0).toUpperCase()}</Text>
            </View>
          )}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>{profile.name}, {profile.age}</Text>
            {profile.verified && <VerifiedBadge />}
          </View>
          <Text style={styles.meta} numberOfLines={1}>{profile.city}, {profile.country} · {cmToFt(profile.heightCm)}</Text>
        </View>
        {!isDesktop && <TouchableOpacity style={styles.editIconBtn} onPress={handlePreview} activeOpacity={0.85}>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
            <Circle cx={12} cy={12} r={3} />
          </Svg>
        </TouchableOpacity>}
        {!isDesktop && <TouchableOpacity style={styles.editIconBtn} onPress={handleEdit} activeOpacity={0.85}>
          <EditIcon />
        </TouchableOpacity>}
      </View>

      <View style={styles.strengthCard}>
        <View style={styles.strengthHeaderRow}>
          <Text style={styles.strengthLabel}>Profile strength</Text>
          <Text style={styles.strengthPercent}>{strength}%</Text>
        </View>
        <View style={styles.strengthTrack}>
          <View style={[styles.strengthFill, { width: `${strength}%` }]} />
        </View>
      </View>

      {!profile.verified && (
        <TouchableOpacity style={styles.verifyCta} onPress={handleGetVerified} activeOpacity={0.85}>
          <ShieldIcon />
          <View style={{ flex: 1 }}>
            <Text style={styles.verifyCtaTitle}>Test selfie verification</Text>
            <Text style={styles.verifyCtaSubtitle}>Try the beta verification workflow.</Text>
          </View>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="9 6 15 12 9 18" />
          </Svg>
        </TouchableOpacity>
      )}
    </>
  );

  const details = (
    <>
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Photos{sortedPhotos.length ? ` · ${sortedPhotos.length}` : ''}</Text>
        {sortedPhotos.length > 0 ? (
          <View style={styles.photoGrid} onLayout={(event) => setGalleryWidth(event.nativeEvent.layout.width)}>
            {sortedPhotos.map((photo, i) => (
              <GalleryTile key={photo.path} url={photo.url} size={tileSize} onOpen={() => setViewerIndex(i)} onFix={handleEdit} />
            ))}
          </View>
        ) : (
          <TouchableOpacity style={styles.noPhotos} onPress={handleEdit} activeOpacity={0.85}>
            <Text style={styles.noPhotosTitle}>No photos on your profile</Text>
            <Text style={styles.noPhotosBody}>Profiles with photos get seen. Tap to add some.</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Belief</Text>
        <View style={styles.beliefBadge}>
          <Text style={styles.beliefText}>{profile.belief}</Text>
        </View>
      </View>

      {!!profile.bio && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>About me</Text>
          <Text style={styles.bio}>{profile.bio}</Text>
        </View>
      )}

      {(profile.prompts || []).length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Prompts</Text>
          {(profile.prompts || []).map((pr, i) => (
            <View key={i} style={styles.promptCard}>
              <Text style={styles.promptQ}>{pr.question}</Text>
              <Text style={styles.promptA}>{pr.answer}</Text>
            </View>
          ))}
        </View>
      )}

      {profile.interests.length > 0 && (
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
      )}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Help & legal</Text>
        <PublicPageLinks />
      </View>
    </>
  );
  const actions = (
      <View style={{ marginTop: isDesktop ? 16 : 28, gap: 10 }}>
        <Button label="See how others see you" onPress={handlePreview} variant="secondary" size="lg" fullWidth />
        <Button label="Edit profile & answers" onPress={handleEdit} variant="primary" size="lg" fullWidth />
        <Button label="Sign out" onPress={handleSignOut} variant="outline" size="lg" fullWidth />
      </View>
  );

  return (
    <ScrollView style={styles.root} contentContainerStyle={[styles.content, (isDesktop || isTablet) && styles.wideContent, isDesktop && styles.desktopContent]} showsVerticalScrollIndicator={false}>
      {isDesktop ? (
        <>
          <Text style={styles.desktopTitle}>Your profile</Text>
          <View style={styles.desktopGrid}>
            <View style={styles.desktopIdentity}>
              {identity}
              {actions}
            </View>
            <View style={styles.desktopDetails}>{details}</View>
          </View>
        </>
      ) : <>{identity}{details}{actions}</>}
      <PhotoViewer photos={sortedPhotos} startIndex={viewerIndex} onClose={() => setViewerIndex(null)} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32 },
  wideContent: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingTop: 20 },
  desktopContent: { maxWidth: 1200, paddingHorizontal: 32, paddingTop: 26 },
  desktopTitle: { fontFamily: 'Nunito_900Black', fontSize: 30, color: colors.ink, letterSpacing: -0.6, marginBottom: 24 },
  desktopGrid: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  desktopIdentity: { width: '38%', maxWidth: 380, minWidth: 250, borderRadius: 22, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, padding: 20 },
  desktopDetails: { flex: 1, minWidth: 0, borderRadius: 22, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, paddingHorizontal: 22, paddingTop: 2, paddingBottom: 24 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  avatarWrap: {
    width: 78, height: 78, borderRadius: 39, overflow: 'hidden',
    borderWidth: 3, borderColor: colors.yellow, backgroundColor: '#DCD6C6',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontFamily: 'Nunito_900Black', fontSize: 22, letterSpacing: -0.4, color: colors.ink, flexShrink: 1 },
  meta: { fontFamily: 'Nunito_600SemiBold', fontSize: 13, color: colors.muted, marginTop: 2 },
  editIconBtn: {
    width: 38, height: 38, borderRadius: 19,
    borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
  },
  strengthCard: {
    backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.line,
    borderRadius: 16, padding: 14, marginBottom: 12,
  },
  strengthHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  strengthLabel: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12.5, color: colors.ink },
  strengthPercent: { fontFamily: 'Nunito_900Black', fontSize: 12.5, color: colors.green },
  strengthTrack: { height: 8, borderRadius: 4, backgroundColor: colors.lineLight, overflow: 'hidden' },
  strengthFill: { height: '100%', borderRadius: 4, backgroundColor: colors.green },
  verifyCta: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.sage, borderWidth: 1.5, borderColor: colors.sageBorder,
    borderRadius: 16, padding: 14, marginBottom: 12,
  },
  verifyCtaTitle: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13.5, color: colors.deepGreen },
  verifyCtaSubtitle: { fontFamily: 'Nunito_600SemiBold', fontSize: 11.5, color: colors.green, marginTop: 1 },
  section: { marginTop: 16 },
  sectionLabel: { fontFamily: 'Nunito_800ExtraBold', fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.green, marginBottom: 9 },
  beliefBadge: { alignSelf: 'flex-start', backgroundColor: colors.green, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 },
  beliefText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: colors.paper },
  bio: { fontFamily: 'Nunito_600SemiBold', fontSize: 14.5, lineHeight: 22, color: colors.ink },
  promptCard: {
    padding: 15, borderRadius: 16, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.line, marginBottom: 10,
  },
  promptQ: { fontFamily: 'Nunito_800ExtraBold', fontSize: 10.5, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.green },
  promptA: { fontFamily: 'Nunito_700Bold', fontSize: 15, lineHeight: 21, color: colors.ink, marginTop: 5 },
  interestsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  interestChip: { backgroundColor: colors.sage, borderRadius: radius.pill, paddingHorizontal: 13, paddingVertical: 8 },
  interestText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: colors.deepGreen },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photoThumb: { borderRadius: 14, overflow: 'hidden', borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#DCD6C6' },
  viewerRoot: { flex: 1, backgroundColor: '#000' },
  viewerCount: { position: 'absolute', top: 54, alignSelf: 'center', fontFamily: 'Nunito_800ExtraBold', fontSize: 14, color: '#fff' },
  viewerClose: { position: 'absolute', top: 46, right: 18, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)' },
  viewerCloseText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: '#fff' },
  viewerArrow: { position: 'absolute', top: '50%', width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  viewerDisabled: { opacity: 0.3 },
  avatarFallback: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sage },
  avatarInitial: { fontFamily: 'Nunito_900Black', fontSize: 30, color: colors.deepGreen },
  photoFailed: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 6, backgroundColor: '#F4F1E7' },
  photoFailedText: { fontFamily: 'Nunito_700Bold', fontSize: 10.5, lineHeight: 14, color: colors.error, textAlign: 'center' },
  noPhotos: { padding: 18, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.line, backgroundColor: colors.white },
  noPhotosTitle: { fontFamily: 'Nunito_800ExtraBold', fontSize: 14, color: colors.ink },
  noPhotosBody: { fontFamily: 'Nunito_600SemiBold', fontSize: 12.5, color: colors.muted, marginTop: 3 },
  emptyRoot: { flex: 1, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 40 },
  emptyTitle: { fontFamily: 'Nunito_800ExtraBold', fontSize: 16, color: colors.muted },
});

export default ProfileScreen;
