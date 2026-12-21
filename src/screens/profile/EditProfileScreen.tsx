// EditProfileScreen — one screen for changing anything on your profile.
//
// Replaces the old "re-walk the onboarding steps" edit flow. Each section
// (photos, basics, place, beliefs, life, interests) is a card with a summary;
// tapping it opens just that section's editor in a sheet. Every change lands
// in the shared draft store, and a single "Save changes" writes it all in one
// go — so nothing is lost by moving between sections, and leaving with
// unsaved edits asks first instead of silently discarding them.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, Modal, StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import Svg, { Polyline } from 'react-native-svg';
import { colors, radius } from '@/theme';
import { Button } from '@/components/common/Button';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useAuthStore } from '@/store/authStore';
import { useProfileStore } from '@/store/profileStore';
import { submitProfile } from '@/api/onboarding.api';
import { deleteProfilePhoto } from '@/services/imageUpload';
import { isValidStep } from '@/utils/onboardingValidation';
import { ONBOARDING_PHOTO_MAX } from '@/utils/onboardingConstants';
import { cmToFt } from '@/data/referenceData';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';

import Step1Basics from '@/screens/onboarding/steps/Step1Basics';
import Step2PlaceHeight from '@/screens/onboarding/steps/Step2PlaceHeight';
import Step3Beliefs from '@/screens/onboarding/steps/Step3Beliefs';
import Step4LifeDetails from '@/screens/onboarding/steps/Step4LifeDetails';
import Step5InterestsBio from '@/screens/onboarding/steps/Step5InterestsBio';
import Step6Photos from '@/screens/onboarding/steps/Step6Photos';

type Draft = ReturnType<typeof useOnboardingStore.getState>;

interface SectionDef {
  key: string;
  title: string;
  /** Which onboarding step's validity rule (and editor) this section uses. */
  step: number;
  Editor: React.ComponentType;
  summary: (d: Draft) => string;
}

const join = (parts: Array<string | undefined | null | false>, sep = ' · ') => parts.filter(Boolean).join(sep);

const SECTIONS: SectionDef[] = [
  {
    key: 'photos', title: 'Photos', step: 6, Editor: Step6Photos,
    summary: (d) => `${d.photos.length} of ${ONBOARDING_PHOTO_MAX} photos`,
  },
  {
    key: 'basics', title: 'The basics', step: 1, Editor: Step1Basics,
    summary: (d) => join([d.name, d.gender, d.showMe.length ? `Shows ${d.showMe.join(', ')}` : '']),
  },
  {
    key: 'place', title: 'Place & height', step: 2, Editor: Step2PlaceHeight,
    summary: (d) => join([join([d.city, d.country], ', '), d.heightCm ? cmToFt(d.heightCm) : '']),
  },
  {
    key: 'beliefs', title: 'Beliefs & intentions', step: 3, Editor: Step3Beliefs,
    summary: (d) => join([d.belief, d.relationshipGoals.join(', '), d.motherTongue]),
  },
  {
    key: 'life', title: 'Your life', step: 4, Editor: Step4LifeDetails,
    summary: (d) => join([d.education, d.work, d.maritalStatus]) || 'Add the details people filter on',
  },
  {
    key: 'about', title: 'Interests & bio', step: 5, Editor: Step5InterestsBio,
    summary: (d) => join([d.interests.length ? `${d.interests.length} interests` : '', d.bio ? d.bio.slice(0, 60) + (d.bio.length > 60 ? '…' : '') : 'No bio yet']),
  },
];

const EDITABLE_KEYS = [
  'name', 'dobDay', 'dobMonth', 'dobYear', 'gender', 'showMe', 'country', 'city', 'heightCm',
  'belief', 'familyBelief', 'relationshipGoals', 'relationshipType', 'motherTongue', 'languages',
  'education', 'school', 'work', 'politicalView', 'maritalStatus', 'haveKids', 'kidsPreference',
  'exercise', 'smoke', 'drink', 'monthlyIncome', 'interests', 'bio',
] as const;

const snapshot = (d: Draft): string =>
  JSON.stringify([EDITABLE_KEYS.map((k) => d[k]), d.photos.map((p) => `${p.position}:${p.path}`)]);

const Chevron = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.muted} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <Polyline points="9 6 15 12 9 18" />
  </Svg>
);

export const EditProfileScreen: React.FC = () => {
  const { isDesktop, isTablet } = useResponsiveLayout();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const draft = useOnboardingStore();
  const setCurrentProfile = useProfileStore((s) => s.setCurrentProfile);

  const baseline = useRef<string | null>(null);
  if (baseline.current === null) baseline.current = snapshot(draft);
  const allowLeave = useRef(false);

  const [openKey, setOpenKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [pendingLeave, setPendingLeave] = useState<any>(null);
  const sheetScroll = useRef<ScrollView>(null);

  const isDirty = snapshot(draft) !== baseline.current;
  const sectionState = useMemo(
    () => SECTIONS.map((s) => ({ ...s, valid: isValidStep(s.step, draft) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draft]
  );
  const allValid = sectionState.every((s) => s.valid);

  // Reached without an edit session (shouldn't happen) — nothing to edit.
  useEffect(() => {
    if (!draft.editing) navigation.goBack();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Leaving with unsaved changes (back button, Android back, swipe) asks first.
  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', (e: any) => {
      if (allowLeave.current || !isDirty) return;
      e.preventDefault();
      setPendingLeave(e.data.action);
    });
    return unsub;
  }, [navigation, isDirty]);

  // On the way out: drop the working copy, and delete any photo that was
  // uploaded this session but never saved so Storage doesn't fill with orphans.
  useEffect(() => {
    return () => {
      const s = useOnboardingStore.getState();
      const saved = new Set(s.savedPhotoPaths ?? []);
      s.photos.filter((p) => !saved.has(p.path)).forEach((p) => deleteProfilePhoto(p.path).catch(() => {}));
      s.reset();
    };
  }, []);

  useEffect(() => {
    sheetScroll.current?.scrollTo({ y: 0, animated: false });
  }, [openKey]);

  const handleSave = useCallback(async () => {
    const userId = useAuthStore.getState().session?.user?.id;
    if (!userId) {
      setError('Your session expired — please sign in again.');
      return;
    }
    setSaving(true);
    setError('');
    const res = await submitProfile(userId, useOnboardingStore.getState());
    setSaving(false);
    if (!res.success || !res.data) {
      setError(res.error || 'Could not save your changes. Try again.');
      return;
    }
    setCurrentProfile(res.data);
    queryClient.invalidateQueries({ queryKey: ['currentProfile'] });
    useOnboardingStore.getState().reset(); // saved → nothing left to discard on exit
    allowLeave.current = true;
    navigation.goBack();
  }, [navigation, queryClient, setCurrentProfile]);

  const confirmDiscard = () => {
    const action = pendingLeave;
    setPendingLeave(null);
    allowLeave.current = true;
    if (action) navigation.dispatch(action);
    else navigation.goBack();
  };

  const open = sectionState.find((s) => s.key === openKey) || null;

  return (
    <SafeAreaView style={[styles.root, (isDesktop || isTablet) && styles.wideRoot]} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="15 5 8 12 15 19" />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.title}>Edit profile</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, isDesktop && styles.desktopContent]} showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>Tap a section to change it. Nothing is saved until you press Save changes.</Text>

        <View style={isDesktop ? styles.desktopGrid : undefined}>
        {sectionState.map((s) => (
          <TouchableOpacity key={s.key} style={[styles.card, isDesktop && styles.desktopCard, !s.valid && styles.cardInvalid]} onPress={() => setOpenKey(s.key)} activeOpacity={0.85}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={styles.cardTitleRow}>
                <Text style={styles.cardTitle}>{s.title}</Text>
                {!s.valid && <Text style={styles.needs}>Needs attention</Text>}
              </View>
              <Text style={styles.cardSummary} numberOfLines={2}>{s.summary(draft) || '—'}</Text>
              {s.key === 'photos' && draft.photos.length > 0 && (
                <View style={styles.thumbRow}>
                  {[...draft.photos].sort((a, b) => a.position - b.position).map((p) => (
                    <View key={p.path} style={styles.thumb}>
                      <Image source={{ uri: p.url }} style={StyleSheet.absoluteFill} contentFit="cover" />
                    </View>
                  ))}
                </View>
              )}
            </View>
            <Chevron />
          </TouchableOpacity>
        ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {!!error && <Text style={styles.errorText}>{error}</Text>}
        {!allValid && <Text style={styles.footerNote}>Finish the sections marked “Needs attention” to save.</Text>}
        <Button
          label={isDirty ? 'Save changes' : 'No changes yet'}
          onPress={handleSave}
          variant="primary"
          size="lg"
          fullWidth
          disabled={!isDirty || !allValid || saving}
          loading={saving}
        />
      </View>

      {/* Section editor */}
      <Modal visible={!!open} animationType="slide" onRequestClose={() => setOpenKey(null)}>
        <SafeAreaView style={[styles.root, (isDesktop || isTablet) && styles.wideSheet]} edges={['top', 'bottom']}>
          <View style={styles.header}>
            <View style={{ width: 60 }} />
            <Text style={styles.title}>{open?.title}</Text>
            <TouchableOpacity onPress={() => setOpenKey(null)} style={styles.doneBtn} activeOpacity={0.85}>
              <Text style={styles.doneText}>Done</Text>
            </TouchableOpacity>
          </View>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView ref={sheetScroll} contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {open ? <open.Editor /> : null}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Unsaved-changes guard */}
      <Modal visible={!!pendingLeave} transparent animationType="fade" onRequestClose={() => setPendingLeave(null)}>
        <View style={styles.dialogBackdrop}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Discard your changes?</Text>
            <Text style={styles.dialogBody}>You have edits that haven't been saved. If you leave now they'll be lost.</Text>
            <View style={{ gap: 10, marginTop: 18 }}>
              <Button label="Keep editing" onPress={() => setPendingLeave(null)} variant="primary" size="md" fullWidth />
              <Button label="Discard changes" onPress={confirmDiscard} variant="outline" size="md" fullWidth />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  wideRoot: { width: '100%', maxWidth: 1000, alignSelf: 'center', paddingTop: 20, paddingBottom: 14 },
  wideSheet: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingTop: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 10 },
  backBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'Nunito_900Black', fontSize: 18, letterSpacing: -0.3, color: colors.ink },
  doneBtn: { width: 60, height: 34, borderRadius: 17, backgroundColor: colors.yellow, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  doneText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: colors.ink },
  content: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24 },
  desktopContent: { paddingTop: 20, paddingHorizontal: 28 },
  desktopGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, alignItems: 'stretch' },
  desktopCard: { width: '48.5%', minHeight: 116, marginBottom: 0 },
  intro: { fontFamily: 'Nunito_600SemiBold', fontSize: 13, lineHeight: 19, color: colors.muted, marginBottom: 14 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.line, borderRadius: 18, padding: 15, marginBottom: 10 },
  cardInvalid: { borderColor: colors.error },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: colors.ink },
  needs: { fontFamily: 'Nunito_800ExtraBold', fontSize: 10.5, color: colors.white, backgroundColor: colors.error, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  cardSummary: { fontFamily: 'Nunito_600SemiBold', fontSize: 13, lineHeight: 18, color: colors.muted, marginTop: 3 },
  thumbRow: { flexDirection: 'row', gap: 6, marginTop: 10 },
  thumb: { width: 44, height: 44, borderRadius: 10, overflow: 'hidden', backgroundColor: '#DCD6C6', borderWidth: 1.5, borderColor: colors.line },
  footer: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 10, gap: 8, borderTopWidth: 1.5, borderTopColor: colors.lineLight, backgroundColor: colors.paper },
  errorText: { fontFamily: 'Nunito_700Bold', fontSize: 12.5, color: colors.error, textAlign: 'center' },
  footerNote: { fontFamily: 'Nunito_600SemiBold', fontSize: 12, color: colors.muted, textAlign: 'center' },
  sheetContent: { paddingHorizontal: 22, paddingTop: 6, paddingBottom: 40 },
  dialogBackdrop: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: 28 },
  dialog: { width: '100%', maxWidth: 380, backgroundColor: colors.paper, borderRadius: 22, borderWidth: 2, borderColor: colors.ink, padding: 22 },
  dialogTitle: { fontFamily: 'Nunito_900Black', fontSize: 19, color: colors.ink },
  dialogBody: { fontFamily: 'Nunito_600SemiBold', fontSize: 13.5, lineHeight: 20, color: colors.muted, marginTop: 8 },
});

export default EditProfileScreen;
