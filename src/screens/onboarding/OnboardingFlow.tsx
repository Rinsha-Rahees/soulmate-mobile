// OnboardingFlow — orchestrates the 7-step flow (6 in edit mode): shared
// header/footer chrome + per-step validation + OTP verification at step 0
// + final profile submission at step 6.
//
// TESTING NOTE: step 0 verified phone-OTP; that call is commented out below
// and replaced with email-OTP (see auth.api.ts / Step0Account.tsx for the
// same swap, same reasoning — no Twilio subscription needed to test).
import React, { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors } from '@/theme';
import { OnboardingHeader } from '@/components/onboarding/OnboardingHeader';
import { OnboardingFooter } from '@/components/onboarding/OnboardingFooter';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useAuthStore } from '@/store/authStore';
import { useProfileStore } from '@/store/profileStore';
import { authApi } from '@/api/auth.api';
import { submitProfile } from '@/api/onboarding.api';
// import { DIALS } from '@/data/referenceData'; // phone-OTP only
import {
  ONBOARDING_TOTAL_STEPS,
  ONBOARDING_EDIT_TOTAL_STEPS,
  ONBOARDING_PHOTO_MIN,
  ONBOARDING_INTERESTS_REQUIRED,
} from '@/utils/onboardingConstants';

import Step0Account from './steps/Step0Account';
import Step1Basics from './steps/Step1Basics';
import Step2PlaceHeight from './steps/Step2PlaceHeight';
import Step3Beliefs from './steps/Step3Beliefs';
import Step4LifeDetails from './steps/Step4LifeDetails';
import Step5InterestsBio from './steps/Step5InterestsBio';
import Step6Photos from './steps/Step6Photos';

const STEPS = [Step0Account, Step1Basics, Step2PlaceHeight, Step3Beliefs, Step4LifeDetails, Step5InterestsBio, Step6Photos];

function isValidStep(step: number, draft: ReturnType<typeof useOnboardingStore.getState>): boolean {
  switch (step) {
    case 0:
      return draft.otpSent && draft.otp.length === 6;
    case 1: {
      const age = draft.dobYear ? new Date().getFullYear() - parseInt(draft.dobYear, 10) : 0;
      return !!draft.name.trim() && !!draft.dobDay && !!draft.dobMonth && draft.dobYear.length === 4 && age >= 18 && !!draft.gender && draft.showMe.length > 0;
    }
    case 2:
      return !!draft.country && !!draft.city && draft.heightCm > 0;
    case 3:
      return !!draft.belief && draft.relationshipGoals.length > 0 && !!draft.relationshipType && !!draft.motherTongue && draft.languages.length > 0;
    case 4:
      return !!draft.education && !!draft.maritalStatus && !!draft.exercise && !!draft.smoke && !!draft.drink;
    case 5:
      // "About me" is optional — only the 5 interests are required to continue.
      return draft.interests.length === ONBOARDING_INTERESTS_REQUIRED;
    case 6:
      return draft.photos.length >= ONBOARDING_PHOTO_MIN && draft.agreedRules;
    default:
      return true;
  }
}

export const OnboardingFlow: React.FC = () => {
  const navigation = useNavigation<any>();
  const draft = useOnboardingStore();
  const setSession = useAuthStore((s) => s.setSession);
  const setCurrentProfile = useProfileStore((s) => s.setCurrentProfile);
  const resetDraft = useOnboardingStore((s) => s.reset);

  const [busy, setBusy] = useState(false);
  const [stepError, setStepError] = useState('');

  const totalSteps = draft.editing ? ONBOARDING_EDIT_TOTAL_STEPS : ONBOARDING_TOTAL_STEPS;
  const canContinue = isValidStep(draft.step, draft);
  const isLastStep = draft.editing ? draft.step === 6 : draft.step === 6;

  const StepComponent = STEPS[draft.step];

  const handleNext = async () => {
    setStepError('');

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
      if (!res.success || !res.data) {
        setStepError(res.error || 'That code didn\'t match. Try again.');
        return;
      }
      setSession(res.data);
      draft.goNext();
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
      const wasEditing = draft.editing;
      setCurrentProfile(res.data);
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

  const handleBack = () => draft.goBack();

  const nextLabel = draft.step === 6 ? (draft.editing ? 'Save changes' : 'Start meeting people') : 'Continue';
  const skipLabel = draft.editing ? 'Done' : 'Skip';
  const showBack = !(draft.editing && draft.step <= 1);
  const showSkip = draft.step !== 0;

  return (
    <View style={styles.root}>
      <OnboardingHeader step={draft.step} totalSteps={totalSteps} showBack={showBack} onBack={handleBack} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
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
