// applyFiltersToProfiles — client-side mirror of profiles.api's SQL filter
// clauses, used to filter the bundled demo people so the Filters sheet is
// testable before Supabase is configured (same demo-first pattern as the
// rest of Discover/Matches/Chat). `distanceKm` is intentionally not
// applied here either — see the note in profiles.api.ts's
// getDiscoveryProfiles for why.
import { DiscoveryFilters, UserProfile } from '@/types';

const genderPrefToGender = (pref: string): string => (pref === 'Nonbinary people' ? 'Nonbinary' : pref);

const overlaps = (a: string[], b: string[]): boolean => a.some((x) => b.includes(x));

export function applyFiltersToProfiles(profiles: UserProfile[], filters: DiscoveryFilters): UserProfile[] {
  return profiles.filter((p) => {
    if (filters.location.length && !filters.location.includes(p.city)) return false;
    if (filters.showMe.length && !filters.showMe.map(genderPrefToGender).includes(p.gender)) return false;
    if (filters.relationshipType.length && !filters.relationshipType.includes(p.relationshipType)) return false;
    if (filters.motherTongue.length && !filters.motherTongue.includes(p.motherTongue)) return false;
    if (filters.languages.length && !overlaps(p.languages, filters.languages)) return false;
    if (filters.education.length && !filters.education.includes(p.education)) return false;
    if (filters.maritalStatus.length && !filters.maritalStatus.includes(p.maritalStatus)) return false;
    if (filters.smoke.length && !filters.smoke.includes(p.smoke)) return false;
    if (filters.drink.length && !filters.drink.includes(p.drink)) return false;
    if (filters.monthlyIncome.length && (!p.monthlyIncome || !filters.monthlyIncome.includes(p.monthlyIncome))) return false;
    if (filters.belief.length && !filters.belief.includes(p.belief)) return false;
    if (filters.goals.length && !overlaps(p.relationshipGoals, filters.goals)) return false;
    if (p.heightCm < filters.heightMin || p.heightCm > filters.heightMax) return false;
    if (p.age < filters.ageMin || p.age > filters.ageMax) return false;
    return true;
  });
}

export default applyFiltersToProfiles;
