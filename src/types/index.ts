// ============================================================================
// AUTH TYPES
// ============================================================================

export interface User {
  id: string;
  phone: string;
  // TESTING: email added alongside phone so the email-OTP test flow (see
  // auth.api.ts — phone-OTP is commented out there, not removed) has
  // somewhere to put the verified address. Optional so both flows compile.
  email?: string;
  created_at: string;
}

export interface AuthSession {
  user: User | null;
  session: {
    access_token: string;
    refresh_token: string;
    expires_at: number;
  } | null;
  isLoading: boolean;
  error: string | null;
}

// ============================================================================
// PROFILE TYPES — field-for-field match to SoulMate.dc.html's onboarding state
// ============================================================================

export type Gender = 'Female' | 'Male' | 'Nonbinary';
export type GenderPreference = 'Female' | 'Male' | 'Nonbinary people';
export type Belief = 'Atheist' | 'Agnostic' | 'Non-religious';
export type FamilyBelief = 'Atheist' | 'Agnostic' | 'Non-religious' | 'Religious' | 'Orthodox / devout';
export type RelationshipGoal = 'Long-term relationship' | 'Life partner' | 'Marriage' | 'Live-in relationship';
export type RelationshipType = 'Monogamy' | 'Non-monogamy' | 'Open relationship';
export type EducationLevel = 'High School' | "Bachelor's Degree" | "Master's Degree" | 'Doctorate / PhD';
export type PoliticalView = 'Left wing' | 'Right wing' | 'Socialist' | 'Communist' | 'Moderate' | 'Apolitical';
export type MaritalStatus = 'Never married' | 'Married' | 'Widowed' | 'Divorced' | 'Separated';
export type HaveKids = 'Have kids' | "Don't have kids";
export type KidsPreference = 'Open to kids' | 'Want kids' | "Don't want kids" | 'Not sure';
export type ExerciseFrequency = 'Active' | 'Sometimes' | 'Rarely' | 'Never';
export type SmokingStatus = 'Yes' | 'Sometimes' | 'Trying to quit' | 'No';
export type DrinkingStatus = 'Yes' | 'Sometimes' | 'Rarely' | 'No';
export type IncomeRange =
  | 'Below 30,000'
  | '50,000 – 1,00,000'
  | '1,00,000 – 2,00,000'
  | '2,00,000 – 3,00,000'
  | 'Above 3,00,000';

export interface ProfilePrompt {
  question: string;
  answer: string;
  position: number;
}

export interface ProfilePhoto {
  path: string; // Storage path, e.g. "{user_id}/1.jpg"
  url: string; // temporary signed Storage URL
  position: number; // 1-6, position 1 = card photo
  isMain: boolean;
}

export interface UserProfile {
  id: string;
  userId: string;

  // Step 1 — basics
  name: string;
  dob: string; // ISO date (YYYY-MM-DD)
  age: number; // derived
  gender: Gender;
  showMe: GenderPreference[];

  // Step 2 — place & height
  country: string;
  city: string;
  heightCm: number;

  // Step 3 — beliefs & intentions
  belief: Belief;
  familyBelief: FamilyBelief | null; // shown only on full profile
  relationshipGoals: RelationshipGoal[]; // up to 3
  relationshipType: RelationshipType;
  motherTongue: string;
  languages: string[];

  // Step 4 — life details
  education: EducationLevel;
  school: string;
  work: string;
  politicalView: PoliticalView;
  maritalStatus: MaritalStatus;
  haveKids: HaveKids;
  kidsPreference: KidsPreference;
  exercise: ExerciseFrequency;
  smoke: SmokingStatus;
  drink: DrinkingStatus;
  monthlyIncome: IncomeRange | null; // private by default

  // Step 5 — interests & bio
  interests: string[]; // exactly 5
  bio: string;

  // Step 6 — photos & agreement
  photos: ProfilePhoto[]; // 2-6
  agreedRules: boolean;

  // system
  verified: boolean;
  profileStrength: number; // 0-100
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;

  // discovery-only, populated per viewer (not stored on the row)
  prompts?: ProfilePrompt[];
  distanceKm?: number;
  matchPercent?: number;
}

// ============================================================================
// ONBOARDING DRAFT — mirrors the Zustand onboardingStore shape
// ============================================================================

export interface OnboardingDraft {
  step: number; // 0-6
  editing: boolean;

  // step 0
  dialIndex: number;
  phone: string; // kept for the commented-out phone-OTP flow (see Step0Account.tsx)
  // TESTING: email-OTP stand-in for phone-OTP (no Twilio subscription needed).
  email: string;
  otpSent: boolean;
  otp: string;

  // step 1
  name: string;
  dobDay: string;
  dobMonth: string;
  dobYear: string;
  gender: Gender | '';
  showMe: GenderPreference[];

  // step 2
  country: string;
  city: string;
  heightCm: number;

  // step 3
  belief: Belief | '';
  familyBelief: FamilyBelief | '';
  relationshipGoals: RelationshipGoal[];
  relationshipType: RelationshipType | '';
  motherTongue: string;
  languages: string[];

  // step 4
  education: EducationLevel | '';
  school: string;
  work: string;
  politicalView: PoliticalView | '';
  maritalStatus: MaritalStatus | '';
  haveKids: HaveKids | '';
  kidsPreference: KidsPreference | '';
  exercise: ExerciseFrequency | '';
  smoke: SmokingStatus | '';
  drink: DrinkingStatus | '';
  monthlyIncome: IncomeRange | '';

  // step 5
  interests: string[];
  bio: string;

  // step 6
  photos: ProfilePhoto[];
  agreedRules: boolean;
}

// ============================================================================
// DISCOVERY / SWIPES / MATCHES
// ============================================================================

export type SwipeAction = 'like' | 'pass';
export type ComplimentHighlightType = 'photo' | 'prompt' | null;

export interface Swipe {
  id: string;
  swiperId: string;
  swipedId: string;
  action: SwipeAction;
  complimentNote: string | null;
  complimentHighlightType: ComplimentHighlightType;
  complimentHighlightRef: string | null; // photo path, or prompt index/question
  createdAt: string;
}

export interface Match {
  id: string;
  userA: string;
  userB: string;
  compatibilityScore: number | null;
  createdAt: string;
}

// ============================================================================
// CHAT
// ============================================================================

export interface Conversation {
  id: string;
  matchId: string;
  userA: string;
  userB: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string | null;
  mediaUrl: string | null;
  createdAt: string;
  readAt: string | null;
}

/** A conversation joined with the *other* participant's card info, for the Matches list. */
export interface ConversationThread extends Conversation {
  otherUserId: string;
  otherName: string;
  otherPhotoUrl: string | null;
  otherVerified: boolean;
  unreadCount: number;
}

/** A just-matched person, for the "new matches" avatar row atop Matches. */
export interface NewMatch {
  matchId: string;
  conversationId: string;
  userId: string;
  name: string;
  photoUrl: string | null;
}

/** Ephemeral typing-indicator broadcast payload — never persisted. */
export interface TypingEvent {
  userId: string;
  isTyping: boolean;
}

/**
 * Someone who liked the current user and hasn't been responded to yet, for
 * the Likes tab. Drops off the list the moment the current user swipes on
 * them (like -> becomes a Match instead, pass -> dismissed) — see
 * getLikesReceived in likes.api.ts.
 */
export interface LikeReceived {
  swipeId: string;
  userId: string;
  name: string;
  age: number;
  belief: string;
  photoUrl: string | null;
  verified: boolean;
  /** Their compliment note, if this like came with one. */
  note: string | null;
  createdAt: string;
}

// ============================================================================
// API ENVELOPE
// ============================================================================

export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  success: boolean;
}

// ============================================================================
// DISCOVERY FILTERS (Phase 3, defined now so filterStore has a stable shape)
// ============================================================================

export interface DiscoveryFilters {
  location: string[];
  heightMin: number;
  heightMax: number;
  showMe: GenderPreference[];
  relationshipType: RelationshipType[];
  motherTongue: string[];
  languages: string[];
  education: EducationLevel[];
  maritalStatus: MaritalStatus[];
  smoke: SmokingStatus[];
  drink: DrinkingStatus[];
  monthlyIncome: IncomeRange[];
  belief: Belief[];
  goals: RelationshipGoal[];
  distanceKm: number;
  ageMin: number;
  ageMax: number;
}

// ============================================================================
// REFERENCE DATA (Supabase ref_* tables — see supabase/reference_data.sql)
// ============================================================================

export interface RefCountry {
  iso2: string;
  name: string;
  phoneCode: string | null;
  flag: string | null;
}

export interface RefCity {
  name: string;
  stateName: string | null;
  countryIso2: string;
  countryName: string;
}

export interface RefLanguage {
  code: string;
  name: string;
  isCommon: boolean;
}
