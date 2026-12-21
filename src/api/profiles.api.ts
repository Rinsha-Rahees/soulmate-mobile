import { UserProfile, ApiResponse, ProfilePhoto, ProfilePrompt, DiscoveryFilters } from '@/types';
import { supabase } from './supabase';

/** 'Nonbinary people' (a GenderPreference, what a viewer wants to see) -> 'Nonbinary' (a Gender, what a candidate is). */
const genderPrefToGender = (pref: string): string => (pref === 'Nonbinary people' ? 'Nonbinary' : pref);

// ----------------------------------------------------------------------------
// Row -> UserProfile mapping (DB is snake_case, app types are camelCase)
// ----------------------------------------------------------------------------
type ProfileRow = Record<string, any>;

export const calcAge = (dob: string): number => {
  const d = new Date(dob);
  if (isNaN(d.getTime())) return 0;
  const diff = Date.now() - d.getTime();
  return Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
};

const mapRow = (row: ProfileRow): UserProfile => {
  const photos: ProfilePhoto[] = (row.profile_photos || [])
    .map((p: any) => {
      const { data } = supabase.storage.from('profile-photos').getPublicUrl(p.path);
      return { path: p.path, url: data.publicUrl, position: p.position, isMain: p.is_main };
    })
    .sort((a: ProfilePhoto, b: ProfilePhoto) => a.position - b.position);

  const prompts: ProfilePrompt[] = (row.profile_prompts || [])
    .map((p: any) => ({ question: p.question, answer: p.answer, position: p.position }))
    .sort((a: ProfilePrompt, b: ProfilePrompt) => a.position - b.position);

  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    dob: row.dob,
    age: calcAge(row.dob),
    gender: row.gender,
    showMe: row.show_me || [],
    country: row.country,
    city: row.city,
    heightCm: row.height_cm,
    belief: row.belief,
    familyBelief: row.family_belief,
    relationshipGoals: row.relationship_goals || [],
    relationshipType: row.relationship_type,
    motherTongue: row.mother_tongue,
    languages: row.languages || [],
    education: row.education,
    school: row.school,
    work: row.work,
    politicalView: row.political_view,
    maritalStatus: row.marital_status,
    haveKids: row.have_kids,
    kidsPreference: row.kids_preference,
    exercise: row.exercise,
    smoke: row.smoke,
    drink: row.drink,
    monthlyIncome: row.monthly_income,
    interests: row.interests || [],
    bio: row.bio,
    photos,
    agreedRules: row.agreed_rules,
    verified: row.verified,
    profileStrength: row.profile_strength,
    isDeleted: row.is_deleted,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    prompts,
  };
};

const SELECT_WITH_RELATIONS = '*, profile_photos(*), profile_prompts(*)';

/** Get a profile by its auth user id */
export const getProfile = async (userId: string): Promise<ApiResponse<UserProfile>> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select(SELECT_WITH_RELATIONS)
      .eq('user_id', userId)
      .single();

    if (error) return { data: null, error: error.message, success: false };
    return { data: mapRow(data), error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/** Get the signed-in user's own profile. A successful null means onboarding has not been completed. */
export const getCurrentProfile = async (expectedUserId?: string): Promise<ApiResponse<UserProfile | null>> => {
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user || (expectedUserId && user.id !== expectedUserId)) {
      return { data: null, error: authError?.message || 'Not authenticated', success: false };
    }

    const { data, error } = await supabase
      .from('profiles')
      .select(SELECT_WITH_RELATIONS)
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) return { data: null, error: error.message, success: false };
    return { data: data ? mapRow(data) : null, error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/** Update the signed-in user's profile (used by the edit-mode onboarding flow) */
export const updateProfile = async (
  userId: string,
  updates: ProfileRow
): Promise<ApiResponse<UserProfile>> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .select(SELECT_WITH_RELATIONS)
      .single();

    if (error) return { data: null, error: error.message, success: false };
    return { data: mapRow(data), error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/**
 * Discovery feed — SQL-backed query (excludes self, anyone already swiped
 * on, and — via the profiles_select_discoverable RLS policy — either side
 * of a block) with the Filters sheet's facets applied as query clauses.
 * `distanceKm` isn't applied: profiles only store a city name, never
 * coordinates, so there's nothing to compute a real distance from — the
 * slider still adjusts and persists, it just doesn't narrow this query
 * (documented in filterStore.ts / the Filters sheet).
 */
export const getDiscoveryProfiles = async (
  currentUserId: string,
  limit: number = 20,
  filters?: DiscoveryFilters
): Promise<ApiResponse<UserProfile[]>> => {
  try {
    const { data: swiped } = await supabase
      .from('swipes')
      .select('swiped_id')
      .eq('swiper_id', currentUserId);

    const excludeIds = [currentUserId, ...(swiped || []).map((s) => s.swiped_id)];

    let query = supabase
      .from('profiles')
      .select(SELECT_WITH_RELATIONS)
      .eq('is_deleted', false)
      .not('user_id', 'in', `(${excludeIds.join(',')})`);

    if (filters) {
      if (filters.location.length) query = query.in('city', filters.location);
      if (filters.showMe.length) query = query.in('gender', filters.showMe.map(genderPrefToGender));
      if (filters.relationshipType.length) query = query.in('relationship_type', filters.relationshipType);
      if (filters.motherTongue.length) query = query.in('mother_tongue', filters.motherTongue);
      if (filters.languages.length) query = query.overlaps('languages', filters.languages);
      if (filters.education.length) query = query.in('education', filters.education);
      if (filters.maritalStatus.length) query = query.in('marital_status', filters.maritalStatus);
      if (filters.smoke.length) query = query.in('smoke', filters.smoke);
      if (filters.drink.length) query = query.in('drink', filters.drink);
      if (filters.monthlyIncome.length) query = query.in('monthly_income', filters.monthlyIncome);
      if (filters.belief.length) query = query.in('belief', filters.belief);
      if (filters.goals.length) query = query.overlaps('relationship_goals', filters.goals);

      query = query.gte('height_cm', filters.heightMin).lte('height_cm', filters.heightMax);

      // age N..M -> dob between (today - M - 1yr, exclusive) and (today - N yrs)
      const today = new Date();
      const dobUpperBound = new Date(today.getFullYear() - filters.ageMin, today.getMonth(), today.getDate());
      const dobLowerBound = new Date(today.getFullYear() - filters.ageMax - 1, today.getMonth(), today.getDate() + 1);
      query = query
        .gte('dob', dobLowerBound.toISOString().slice(0, 10))
        .lte('dob', dobUpperBound.toISOString().slice(0, 10));
    }

    const { data, error } = await query.order('created_at', { ascending: false }).limit(limit);

    if (error) return { data: null, error: error.message, success: false };
    return { data: (data || []).map(mapRow), error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/**
 * Batch-fetch a small profile summary (userId, name, main photo, verified)
 * for a set of user ids — used by Matches/Chat to label the *other*
 * participant without a per-thread round trip. Not a full UserProfile:
 * skips prompts/interests/etc. that Matches/Chat never render.
 */
export interface ProfileSummary {
  userId: string;
  name: string;
  photoUrl: string | null;
  verified: boolean;
}

export const getProfileSummaries = async (userIds: string[]): Promise<ApiResponse<ProfileSummary[]>> => {
  if (userIds.length === 0) return { data: [], error: null, success: true };
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('user_id, name, verified, profile_photos(path, position)')
      .in('user_id', userIds);

    if (error) return { data: null, error: error.message, success: false };

    const summaries: ProfileSummary[] = (data || []).map((row: any) => {
      const mainPhoto = (row.profile_photos || []).sort((a: any, b: any) => a.position - b.position)[0];
      const photoUrl = mainPhoto ? supabase.storage.from('profile-photos').getPublicUrl(mainPhoto.path).data.publicUrl : null;
      return { userId: row.user_id, name: row.name, photoUrl, verified: row.verified };
    });

    return { data: summaries, error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

/** Soft-delete the signed-in user's profile */
export const deleteProfile = async (userId: string): Promise<ApiResponse<boolean>> => {
  try {
    const { error } = await supabase.from('profiles').update({ is_deleted: true }).eq('user_id', userId);
    if (error) return { data: false, error: error.message, success: false };
    return { data: true, error: null, success: true };
  } catch (err) {
    return { data: false, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
};

export const profilesApi = { getProfile, getCurrentProfile, updateProfile, getDiscoveryProfiles, getProfileSummaries, deleteProfile };

export default profilesApi;
