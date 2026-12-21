// onboardingStore — persisted draft for the 7-step onboarding flow.
// AsyncStorage-backed so a killed app doesn't lose onboarding progress.
// Cleared once the profile is successfully written (see onboarding.api.ts).
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { OnboardingDraft } from '@/types';

interface OnboardingStore extends OnboardingDraft {
  ownerUserId: string | null;
  /** Storage paths already saved to the profile when editing began. Photos not in this list were uploaded during this session and are safe to delete if dropped. */
  savedPhotoPaths: string[];
  set: <K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) => void;
  toggle: (key: keyof OnboardingDraft, value: string, max?: number) => void;
  goNext: () => void;
  goBack: () => void;
  resumeForUser: (userId: string, email: string) => void;
  startEditing: (existing: Partial<OnboardingDraft>) => void;
  reset: () => void;
}

const initialDraft: OnboardingDraft = {
  step: 0,
  editing: false,

  dialIndex: 0,
  phone: '', // kept for the commented-out phone-OTP flow
  email: '', // TESTING: email-OTP stand-in for phone-OTP
  otpSent: false,
  otp: '',

  name: '',
  dobDay: '',
  dobMonth: '',
  dobYear: '',
  gender: '',
  showMe: [],

  country: 'India',
  city: 'Bengaluru',
  heightCm: 168,

  belief: '',
  familyBelief: '',
  relationshipGoals: [],
  relationshipType: '',
  motherTongue: 'English',
  languages: ['English'],

  education: '',
  school: '',
  work: '',
  politicalView: '',
  maritalStatus: '',
  haveKids: '',
  kidsPreference: '',
  exercise: '',
  smoke: '',
  drink: '',
  monthlyIncome: '',

  interests: [],
  bio: '',

  photos: [],
  agreedRules: false,
};

export const useOnboardingStore = create<OnboardingStore>()(
  persist(
    (set, get) => ({
      ...initialDraft,
      ownerUserId: null,
      savedPhotoPaths: [],

      set: (key, value) => set({ [key]: value } as Partial<OnboardingDraft>),

      toggle: (key, value, max) =>
        set((state) => {
          const current = (state[key] as unknown as string[]) || [];
          const has = current.includes(value);
          if (!has && max && current.length >= max) return {};
          return { [key]: has ? current.filter((v) => v !== value) : [...current, value] } as Partial<OnboardingDraft>;
        }),

      goNext: () => {
        const { step } = get();
        const lastStep = 6;
        if (step >= lastStep) return;
        set({ step: step + 1 });
      },

      goBack: () => {
        const { step, editing } = get();
        const floor = editing ? 1 : 0;
        set({ step: Math.max(floor, step - 1) });
      },

      resumeForUser: (userId, email) =>
        set((state) => {
          // Older drafts predate ownerUserId. A saved, signed-in draft with the
          // same email can still be resumed after upgrading the app.
          const legacyDraft = !state.ownerUserId && state.step > 0 && !state.editing &&
            !!email && state.email.toLowerCase() === email.toLowerCase();
          const sameUser = !state.editing && (state.ownerUserId === userId || legacyDraft);
          return sameUser
            ? { ownerUserId: userId, email, step: Math.max(state.step, 1), otp: '', otpSent: false }
            : { ...initialDraft, ownerUserId: userId, email, step: 1, savedPhotoPaths: [] };
        }),

      startEditing: (existing) =>
        set({ ...existing, editing: true, step: 1, savedPhotoPaths: (existing.photos || []).map((p) => p.path) }),

      reset: () => set({ ...initialDraft, ownerUserId: null, savedPhotoPaths: [] }),
    }),
    {
      name: 'onboarding-draft',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
    }
  )
);

export const selectDraft = (state: OnboardingStore): OnboardingDraft => state;

export default useOnboardingStore;
