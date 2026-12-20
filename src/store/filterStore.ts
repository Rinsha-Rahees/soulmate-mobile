// filterStore — persisted Discover filter selections, matching
// SoulMate.dc.html's `showFilter` sheet field-for-field (the DiscoveryFilters
// shape it fills was already defined in types/index.ts back in Phase 1
// specifically for this). Empty arrays mean "keep that facet open" per the
// sheet's own copy; heightMin/Max and ageMin/Max default to their sliders'
// full range (i.e. unrestricted) rather than the design's arbitrary-looking
// defaults, so a fresh install never silently narrows discovery.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DiscoveryFilters } from '@/types';

type ArrayFilterKey = {
  [K in keyof DiscoveryFilters]: DiscoveryFilters[K] extends unknown[] ? K : never;
}[keyof DiscoveryFilters];

export const FILTER_BOUNDS = {
  heightMin: 120,
  heightMax: 220,
  distanceMin: 1,
  distanceMax: 200,
  ageMin: 18,
  ageMax: 60,
};

export const FILTER_DEFAULTS: DiscoveryFilters = {
  location: [],
  heightMin: FILTER_BOUNDS.heightMin,
  heightMax: FILTER_BOUNDS.heightMax,
  showMe: [],
  relationshipType: [],
  motherTongue: [],
  languages: [],
  education: [],
  maritalStatus: [],
  smoke: [],
  drink: [],
  monthlyIncome: [],
  belief: [],
  goals: [],
  distanceKm: FILTER_BOUNDS.distanceMax,
  ageMin: FILTER_BOUNDS.ageMin,
  ageMax: FILTER_BOUNDS.ageMax,
};

interface FilterStore {
  filters: DiscoveryFilters;
  toggle: (key: ArrayFilterKey, value: string, max?: number) => void;
  setList: (key: ArrayFilterKey, values: string[]) => void;
  setHeightRange: (min: number, max: number) => void;
  setAgeRange: (min: number, max: number) => void;
  setHeightMin: (v: number) => void;
  setHeightMax: (v: number) => void;
  setAgeMin: (v: number) => void;
  setAgeMax: (v: number) => void;
  setDistanceKm: (v: number) => void;
  reset: () => void;
}

export const useFilterStore = create<FilterStore>()(
  persist(
    (set) => ({
      filters: FILTER_DEFAULTS,

      toggle: (key, value, max) =>
        set((state) => {
          const current = state.filters[key] as unknown as string[];
          const has = current.includes(value);
          if (!has && max && current.length >= max) return state;
          const next = has ? current.filter((v) => v !== value) : [...current, value];
          return { filters: { ...state.filters, [key]: next } as DiscoveryFilters };
        }),

      setList: (key, values) => set((state) => ({ filters: { ...state.filters, [key]: values } as DiscoveryFilters })),

      setHeightRange: (min, max) => set((state) => ({ filters: { ...state.filters, heightMin: min, heightMax: max } })),
      setAgeRange: (min, max) => set((state) => ({ filters: { ...state.filters, ageMin: min, ageMax: max } })),

      setHeightMin: (v) =>
        set((state) => ({ filters: { ...state.filters, heightMin: Math.min(v, state.filters.heightMax - 1) } })),
      setHeightMax: (v) =>
        set((state) => ({ filters: { ...state.filters, heightMax: Math.max(v, state.filters.heightMin + 1) } })),
      setAgeMin: (v) =>
        set((state) => ({ filters: { ...state.filters, ageMin: Math.min(v, state.filters.ageMax - 1) } })),
      setAgeMax: (v) =>
        set((state) => ({ filters: { ...state.filters, ageMax: Math.max(v, state.filters.ageMin + 1) } })),
      setDistanceKm: (v) => set((state) => ({ filters: { ...state.filters, distanceKm: v } })),

      reset: () => set({ filters: FILTER_DEFAULTS }),
    }),
    {
      name: 'discovery-filters',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
    }
  )
);

/** True if any facet narrows discovery beyond the defaults — drives the filter icon's active dot. */
export function hasActiveFilters(f: DiscoveryFilters): boolean {
  return (
    f.location.length > 0 ||
    f.showMe.length > 0 ||
    f.relationshipType.length > 0 ||
    f.motherTongue.length > 0 ||
    f.languages.length > 0 ||
    f.education.length > 0 ||
    f.maritalStatus.length > 0 ||
    f.smoke.length > 0 ||
    f.drink.length > 0 ||
    f.monthlyIncome.length > 0 ||
    f.belief.length > 0 ||
    f.goals.length > 0 ||
    f.heightMin !== FILTER_DEFAULTS.heightMin ||
    f.heightMax !== FILTER_DEFAULTS.heightMax ||
    f.ageMin !== FILTER_DEFAULTS.ageMin ||
    f.ageMax !== FILTER_DEFAULTS.ageMax
    // distanceKm deliberately excluded: it isn't applied to the discovery
    // query (see profiles.api.ts), so it shouldn't light up the "filters
    // active" dot as if it were narrowing results.
  );
}

export default useFilterStore;
