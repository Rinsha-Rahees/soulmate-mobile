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
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const draft = useOnboardingStore();
  const user = useAuthStore((s) => s.session?.user);
  const setSession = useAuthStore((s) => s.setSession);
  const setCurrentProfile = useProfileStore((s) => s.setCurrentProfile);
  const resetDraft = useOnboardingStore((s) => s.reset);

  const [busy, setBusy] = useState(false);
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

    if (busy) return;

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
    if (busy) return;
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
    <View style={styles.root}>
      <OnboardingHeader step={draft.step} totalSteps={totalSteps} showBack={showBack} onBack={handleBack} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} style={styles.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <StepComponent />
        </ScrollView>
      </KeyboardAvoidingView>

      <OnboardingFooter
        onSkip={handleSkip}
        onNext={handleNext}
        skipLabel={skipLabel}
        nextLabel={nextLabel}
        showSkip={showSkip}
        nextDisabled={!canContinue || busy}
        nextLoading={busy}
      />
      {!!stepError && <View style={styles.errorBar}><ErrorText>{stepError}</ErrorText></View>}
    </View>
  );
};

const ErrorText: React.FC<{ children: string }> = ({ children }) => (
  <Text style={{ fontFamily: 'Nunito_600SemiBold', fontSize: 12.5, color: colors.error, textAlign: 'center' }}>{children}</Text>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 22, paddingTop: 6, paddingBottom: 10 },
  errorBar: { paddingHorizontal: 22, paddingBottom: 10 },
});

export default OnboardingFlow;
