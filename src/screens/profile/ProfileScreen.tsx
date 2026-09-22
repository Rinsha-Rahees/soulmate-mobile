// ProfileScreen — the fuller Profile tab from SoulMate.dc.html's `isProfile`
// screen: avatar + name, a profile-strength meter, a "Get the verified
// badge" CTA (verification itself ships in Phase 3 — this is just the
// entry point, and taps explain that plainly rather than pretending to
// start a flow that doesn't exist yet), belief badge, bio, prompts,
// interests, a photo grid, "Edit profile & answers" (re-enters the 7-step
// onboarding flow in edit mode via useOnboardingStore.startEditing), and
// Sign out.
import React, { useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import Svg, { Polyline, Path } from 'react-native-svg';
import { colors, radius } from '@/theme';
import { Button } from '@/components/common/Button';
import { useProfileStore } from '@/store/profileStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useAuth } from '@/hooks/useAuth';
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

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const profile = useProfileStore((s) => s.currentProfile);
  const clearProfile = useProfileStore((s) => s.clearProfile);
  const startEditing = useOnboardingStore((s) => s.startEditing);
  const { signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    clearProfile();
  };

  const handleEdit = useCallback(() => {
    if (!profile) return;
    startEditing(profileToDraft(profile));
    navigation.navigate('EditProfile');
  }, [profile, startEditing, navigation]);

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
  const extraPhotos = photos.slice(1);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.headerRow}>
        <View style={styles.avatarWrap}>
          <Image source={{ uri: photos[0]?.url }} style={StyleSheet.absoluteFill} contentFit="cover" />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>{profile.name}, {profile.age}</Text>
            {profile.verified && <VerifiedBadge />}
          </View>
          <Text style={styles.meta} numberOfLines={1}>{profile.city}, {profile.country} · {cmToFt(profile.heightCm)}</Text>
        </View>
        <TouchableOpacity style={styles.editIconBtn} onPress={handleEdit} activeOpacity={0.85}>
          <EditIcon />
        </TouchableOpacity>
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
            <Text style={styles.verifyCtaTitle}>Get the verified badge</Text>
            <Text style={styles.verifyCtaSubtitle}>Show people your profile is really you.</Text>
          </View>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="9 6 15 12 9 18" />
          </Svg>
        </TouchableOpacity>
      )}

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

      {extraPhotos.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Photos</Text>
          <View style={styles.photoGrid}>
            {extraPhotos.map((photo, i) => (
              <View key={i} style={styles.photoThumb}>
                <Image source={{ uri: photo.url }} style={StyleSheet.absoluteFill} contentFit="cover" />
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={{ marginTop: 28, gap: 10 }}>
        <Button label="Edit profile & answers" onPress={handleEdit} variant="primary" size="lg" fullWidth />
        <Button label="Sign out" onPress={handleSignOut} variant="outline" size="lg" fullWidth />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 },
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
  photoThumb: { width: '31%', aspectRatio: 0.8, borderRadius: 14, overflow: 'hidden', borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#DCD6C6' },
  emptyRoot: { flex: 1, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 40 },
  emptyTitle: { fontFamily: 'Nunito_800ExtraBold', fontSize: 16, color: colors.muted },
});

export default ProfileScreen;
