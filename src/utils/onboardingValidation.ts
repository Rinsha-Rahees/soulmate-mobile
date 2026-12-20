// Per-step validity for the onboarding draft — shared by the first-time
// onboarding flow (gates "Continue") and the Edit profile screen (gates
// "Save changes" and flags incomplete sections).
import { useOnboardingStore } from '@/store/onboardingStore';
import { ONBOARDING_PHOTO_MIN, ONBOARDING_INTERESTS_REQUIRED } from '@/utils/onboardingConstants';

type Draft = ReturnType<typeof useOnboardingStore.getState>;

export function isValidStep(step: number, draft: Draft): boolean {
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
