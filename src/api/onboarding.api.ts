import { supabase } from './supabase';
import { ApiResponse, OnboardingDraft, UserProfile } from '@/types';
import { getCurrentProfile } from './profiles.api';
import { getAgeFromDateParts } from '@/utils/onboardingValidation';

/**
 * submitProfile — writes the completed onboarding draft as a `profiles` row.
 * Photos are already uploaded to Storage by the time this runs (Step6Photos
 * uploads on pick); this just persists the profile fields + photo metadata.
 */
export async function submitProfile(
  userId: string,
  draft: OnboardingDraft
): Promise<ApiResponse<UserProfile>> {
  try {
    const age = getAgeFromDateParts(draft.dobYear, draft.dobMonth, draft.dobDay);
    if (age === null || age < 18) {
      return { data: null, error: 'A valid date of birth showing an age of 18 or older is required.', success: false };
    }
    const dob = `${draft.dobYear}-${draft.dobMonth.padStart(2, '0')}-${draft.dobDay.padStart(2, '0')}`;

    const row = {
      user_id: userId,
      name: draft.name,
      dob,
      gender: draft.gender,
      show_me: draft.showMe,
      country: draft.country,
      city: draft.city,
      height_cm: draft.heightCm,
      belief: draft.belief,
      family_belief: draft.familyBelief || null,
      relationship_goals: draft.relationshipGoals,
      relationship_type: draft.relationshipType || null,
      mother_tongue: draft.motherTongue || null,
      languages: draft.languages,
      education: draft.education || null,
      school: draft.school || null,
      work: draft.work || null,
      political_view: draft.politicalView || null,
      marital_status: draft.maritalStatus || null,
      have_kids: draft.haveKids || null,
      kids_preference: draft.kidsPreference || null,
      exercise: draft.exercise || null,
      smoke: draft.smoke || null,
      drink: draft.drink || null,
      monthly_income: draft.monthlyIncome || null,
      interests: draft.interests,
      bio: draft.bio,
      agreed_rules: draft.agreedRules,
    };

    const isEditing = draft.editing;
    if (isEditing) (row as Record<string, unknown>).updated_at = new Date().toISOString();

    const { data: profileRow, error: profileError } = isEditing
      ? await supabase.from('profiles').update(row).eq('user_id', userId).select().single()
      : await supabase.from('profiles').insert(row).select().single();

    if (profileError) {
      // A returning account may already have a profile if an older app sent
      // the user through onboarding, or the first save completed before a retry.
      // Restore the existing profile without changing its saved details.
      if (!isEditing && profileError.code === '23505') {
        const existing = await getCurrentProfile(userId);
        if (existing.success && existing.data) return { data: existing.data, error: null, success: true };
      }
      return { data: null, error: profileError.message, success: false };
    }

    // Remember which Storage files the profile pointed at before this save, so
    // the ones that were replaced or removed can be deleted once it succeeds.
    let previousPaths: string[] = [];
    if (isEditing) {
      const { data: prevRows } = await supabase.from('profile_photos').select('path').eq('profile_id', profileRow.id);
      previousPaths = (prevRows || []).map((r: { path: string }) => r.path);
    }

    // Photo metadata: upsert one row per position (files were already
    // uploaded to Storage during Step6Photos).
    const photoRows = draft.photos.map((p) => ({
      profile_id: profileRow.id,
      path: p.path,
      position: p.position,
      is_main: p.isMain,
    }));

    if (photoRows.length > 0) {
      const { error: photoError } = await supabase
        .from('profile_photos')
        .upsert(photoRows, { onConflict: 'profile_id,position' });
      if (photoError) {
        return { data: null, error: photoError.message, success: false };
      }
    }

    // When editing an existing profile, a position the user removed in this
    // session (Step6Photos already deleted its Storage object) still has a
    // leftover profile_photos row from before — upsert only touches
    // positions present in draft.photos, it never removes ones that
    // disappeared. Clear those out so Discover/profile views can't end up
    // pointing at a deleted Storage object.
    if (isEditing) {
      const keepPositions = draft.photos.map((p) => p.position);
      const staleQuery = supabase.from('profile_photos').delete().eq('profile_id', profileRow.id);
      const { error: staleError } =
        keepPositions.length > 0
          ? await staleQuery.not('position', 'in', `(${keepPositions.join(',')})`)
          : await staleQuery;
      if (staleError) {
        return { data: null, error: staleError.message, success: false };
      }
    }

    // Everything is saved — now it's safe to delete the files this save replaced.
    if (isEditing) {
      const keep = new Set(draft.photos.map((p) => p.path));
      const orphaned = previousPaths.filter((p) => !keep.has(p));
      if (orphaned.length > 0) {
        const { error: cleanupError } = await supabase.storage.from('profile-photos').remove(orphaned);
        if (cleanupError) console.warn('Could not remove replaced photos from Storage:', cleanupError.message);
      }
    }

    // `profileRow` above is just the raw `profiles` table row from the
    // insert/update `.select()` — snake_case columns, no joined photos or
    // prompts. Returning it directly (as earlier code here did, via an
    // `as unknown as UserProfile` cast) is what left `currentProfile.photos`
    // — and every other camelCase field — undefined once it got cached in
    // profileStore, which is what crashed ProfileScreen's `profile.photos
    // .slice(1)`. Re-fetching through getCurrentProfile() gives back the real,
    // fully mapped UserProfile (photos: [] at minimum, never undefined).
    const fullProfile = await getCurrentProfile(userId);
    if (!fullProfile.success || !fullProfile.data) {
      return { data: null, error: fullProfile.error || 'Profile saved but could not be reloaded', success: false };
    }

    return { data: fullProfile.data, error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error', success: false };
  }
}

export async function hasCompletedProfile(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', userId)
    .eq('is_deleted', false)
    .maybeSingle();
  return !error && !!data;
}
