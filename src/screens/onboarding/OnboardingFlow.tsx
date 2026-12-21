// OnboardingFlow — orchestrates the 7-step flow (6 in edit mode): shared
// header/footer chrome + per-step validation + OTP verification at step 0
// + final profile submission at step 6.
//
// TESTING NOTE: step 0 verified phone-OTP; that call is commented out below
// and replaced with email-OTP (see auth.api.ts / Step0Account.tsx for the
// same swap, same reasoning — no Twilio subscription needed to test).
import React, { useState, useRef, useEffect } from 'react';
import { ActivityIndicator, View, Text, ScrollView, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { colors } from '@/theme';
import { PublicPageLinks } from '@/components/common/PublicPageLinks';
import { BrandMark } from '@/components/common/BrandMark';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { OnboardingHeader } from '@/components/onboarding/OnboardingHeader';
import { OnboardingFooter } from '@/components/onboarding/OnboardingFooter';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useAuthStore } from '@/store/authStore';
import { useProfileStore } from '@/store/profileStore';
import { authApi } from '@/api/auth.api';
import { submitProfile } from '@/api/onboarding.api';
import { isValidStep } from '@/utils/onboardingValidation';
// import { DIALS } from '@/data/referenceData'; // phone-OTP only
import { ONBOARDING_TOTAL_STEPS, ONBOARDING_EDIT_TOTAL_STEPS } from '@/utils/onboardingConstants';

import Step0Account from './steps/Step0Account';
import Step1Basics from './steps/Step1Basics';
import Step2PlaceHeight from './steps/Step2PlaceHeight';
import Step3Beliefs from './steps/Step3Beliefs';
import Step4LifeDetails from './steps/Step4LifeDetails';
import Step5InterestsBio from './steps/Step5InterestsBio';
import Step6Photos from './steps/Step6Photos';

const STEPS = [Step0Account, Step1Basics, Step2PlaceHeight, Step3Beliefs, Step4LifeDetails, Step5InterestsBio, Step6Photos];

export const OnboardingFlow: React.FC = () => {
  const { isDesktop, isTablet } = useResponsiveLayout();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const draft = useOnboardingStore();
  const user = useAuthStore((s) => s.session?.user);
  const setSession = useAuthStore((s) => s.setSession);
  const setCurrentProfile = useProfileStore((s) => s.setCurrentProfile);
  const resetDraft = useOnboardingStore((s) => s.reset);

  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [stepError, setStepError] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  // Authenticated new users can resume their own draft after an app restart.
  // A signed-out user must verify their email before continuing a draft.
  const needsDraftRestore = !!user && !draft.editing && (draft.ownerUserId !== user.id || draft.step === 0);
  const needsAccountStep = !user && draft.step !== 0;

  useEffect(() => {
    if (user && needsDraftRestore) {
      draft.resumeForUser(user.id, user.email || draft.email);
    } else if (needsAccountStep) {
      draft.set('step', 0);
      draft.set('otp', '');
      draft.set('otpSent', false);
    }
  }, [user, needsDraftRestore, needsAccountStep, draft.email, draft.resumeForUser, draft.set]);

  // Every step renders inside the same ScrollView, so React Native keeps the
  // previous step's scroll offset when the content swaps. Reset to the top
  // whenever the step changes so each page opens at its heading.
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [draft.step]);

  const totalSteps = draft.editing ? ONBOARDING_EDIT_TOTAL_STEPS : ONBOARDING_TOTAL_STEPS;
  const canContinue = isValidStep(draft.step, draft);
  const isLastStep = draft.editing ? draft.step === 6 : draft.step === 6;

  const StepComponent = STEPS[draft.step];

  const handleNext = async () => {
    setStepError('');

    if (busy || googleBusy) return;

    if (draft.step === 0) {
      // Step 0's "Continue" verifies the OTP and opens a real Supabase session.
      setBusy(true);
      /* PHONE OTP — commented out for testing, see note at top of file.
      const [, code] = DIALS[draft.dialIndex];
      const fullPhone = `${code}${draft.phone.replace(/\s/g, '')}`;
      const res = await authApi.verifyOTP(fullPhone, draft.otp);
      */
      // TESTING: email-OTP stand-in for the phone-OTP verify call above.
      const res = await authApi.verifyEmailOTP(draft.email, draft.otp);
      setBusy(false);
      if (!res.success || !res.data?.user) {
        setStepError(res.error || 'That code didn\'t match. Try again.');
        return;
      }
      draft.resumeForUser(res.data.user.id, res.data.user.email || draft.email);
      setSession(res.data);
      return;
    }

    if (isLastStep) {
      const userId = useAuthStore.getState().session?.user?.id;
      if (!userId) {
        setStepError('Your session expired — please verify your email again.');
        return;
      }
      setBusy(true);
      const res = await submitProfile(userId, draft);
      setBusy(false);
      if (!res.success || !res.data) {
        setStepError(res.error || 'Could not save your profile. Try again.');
        return;
      }
      if (useAuthStore.getState().session?.user?.id !== userId) return;
      const wasEditing = draft.editing;
      await queryClient.cancelQueries({ queryKey: ['currentProfile', userId] });
      if (useAuthStore.getState().session?.user?.id !== userId) return;
      setCurrentProfile(res.data);
      queryClient.setQueryData(['currentProfile', userId], res.data);
      resetDraft();
      if (wasEditing && navigation.canGoBack()) navigation.goBack();
      return;
    }

    draft.goNext();
  };

  const handleSkip = () => {
    if (draft.step === 0) return; // verifying your email is mandatory — nothing to skip to
    if (draft.editing) {
      // "Done" in edit mode — discard in-progress edits on this step, return.
      resetDraft();
      if (navigation.canGoBack()) navigation.goBack();
      return;
    }
    draft.goNext();
  };

  const handleBack = async () => {
    if (busy || googleBusy) return;
    if (user && !draft.editing && draft.step === 1) {
      setBusy(true);
      const res = await authApi.signOut();
      setBusy(false);
      if (!res.success) setStepError(res.error || 'Could not sign out. Try again.');
      return;
    }
    draft.goBack();
  };

  const nextLabel = draft.step === 6 ? (draft.editing ? 'Save changes' : 'Start meeting people') : 'Continue';
  const skipLabel = draft.editing ? 'Done' : 'Skip';
  const showBack = !(draft.editing && draft.step <= 1);
  const showSkip = draft.step !== 0;

  if (needsDraftRestore || needsAccountStep) {
    return <View style={[styles.root, { justifyContent: 'center' }]}><ActivityIndicator color={colors.green} /></View>;
  }

  return (
    <View style={[styles.root, isDesktop && styles.desktopRoot]}>
      {isDesktop && (
        <View style={styles.brandPane}>
          <View style={styles.brandLockup}>
            <BrandMark size={56} />
            <Text style={styles.brandName}>Godless Duo</Text>
          </View>
          <View style={styles.brandMessage}>
            <Text style={styles.brandHeading}>Connect through shared beliefs.</Text>
            <Text style={styles.brandSubtitle}>A dating space for atheists, agnostics and non-religious people.</Text>
          </View>
          <Text style={styles.brandTagline}>Secular Connect</Text>
        </View>
      )}
      <View style={[styles.formPane, isDesktop && styles.desktopFormPane]}>
        <View style={[styles.form, (isDesktop || isTablet) && styles.wideForm, isDesktop && styles.desktopForm]}>
          <OnboardingHeader step={draft.step} totalSteps={totalSteps} showBack={showBack} onBack={handleBack} />
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView ref={scrollRef} style={styles.scroll} keyboardShouldPersistTaps="handled"
              contentContainerStyle={[styles.scrollContent, isDesktop && styles.desktopScrollContent, isDesktop && draft.step === 0 && styles.desktopAccountContent]}
              showsVerticalScrollIndicator={false}>
              {draft.step === 0 ? <Step0Account busy={busy} onGoogleBusy={setGoogleBusy} /> : <StepComponent />}
            </ScrollView>
          </KeyboardAvoidingView>
          <OnboardingFooter
            onSkip={handleSkip}
            onNext={handleNext}
            skipLabel={skipLabel}
            nextLabel={nextLabel}
            showSkip={showSkip}
            nextDisabled={!canContinue || busy || googleBusy}
            nextLoading={busy}
          />
          {draft.step === 0 && (
            <View style={styles.legalFooter}>
              <PublicPageLinks compact />
            </View>
          )}
          {!!stepError && <View style={styles.errorBar}><ErrorText>{stepError}</ErrorText></View>}
        </View>
      </View>
    </View>
  );
};

const ErrorText: React.FC<{ children: string }> = ({ children }) => (
  <Text style={{ fontFamily: 'Nunito_600SemiBold', fontSize: 12.5, color: colors.error, textAlign: 'center' }}>{children}</Text>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  desktopRoot: { flexDirection: 'row' },
  brandPane: { flex: 0.9, backgroundColor: colors.green, paddingHorizontal: 48, paddingVertical: 42, justifyContent: 'space-between' },
  brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  brandName: { fontFamily: 'Nunito_900Black', color: colors.paper, fontSize: 27, letterSpacing: -0.6 },
  brandMessage: { maxWidth: 520, gap: 18, paddingVertical: 24 },
  brandHeading: { fontFamily: 'Nunito_900Black', fontSize: 48, lineHeight: 55, letterSpacing: -1.5, color: colors.paper },
  brandSubtitle: { fontFamily: 'Nunito_600SemiBold', fontSize: 19, lineHeight: 30, color: colors.paper, opacity: 0.85 },
  brandTagline: { fontFamily: 'Nunito_800ExtraBold', fontSize: 14, color: colors.yellow },
  formPane: { flex: 1 },
  desktopFormPane: { justifyContent: 'center', alignItems: 'center', padding: 24 },
  form: { flex: 1, width: '100%' },
  wideForm: { maxWidth: 620, alignSelf: 'center' },
  desktopForm: { maxHeight: 760, backgroundColor: colors.paper, borderWidth: 1.5, borderColor: colors.line, borderRadius: 24, paddingVertical: 18, paddingHorizontal: 14, overflow: 'hidden' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 22, paddingTop: 6, paddingBottom: 10 },
  desktopScrollContent: { paddingTop: 16, paddingBottom: 18 },
  desktopAccountContent: { flexGrow: 1, justifyContent: 'center' },
  errorBar: { paddingHorizontal: 22, paddingBottom: 10 },
  legalFooter: { paddingHorizontal: 22, paddingTop: 4, paddingBottom: 10 },
});

export default OnboardingFlow;
