import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getCountries, searchCities, searchLanguages } from '@/api/reference.api';

/** Returns `value` only after it has stopped changing for `delayMs` — keeps typeahead from firing a query per keystroke. */
export function useDebouncedValue<T>(value: T, delayMs: number = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

/** Countries never change at runtime — fetch once and keep for the whole session. */
export const useCountries = () =>
  useQuery({
    queryKey: ['ref', 'countries'],
    queryFn: getCountries,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 1,
  });

/** City typeahead. `countryIso2: null` = all countries (Discover filters). Needs 2+ characters. */
export const useCitySearch = (countryIso2: string | null | undefined, query: string, enabled: boolean = true) => {
  const q = useDebouncedValue(query.trim());
  const active = enabled && q.length >= 2 && countryIso2 !== undefined;
  const result = useQuery({
    queryKey: ['ref', 'cities', countryIso2 ?? 'all', q],
    queryFn: () => searchCities(countryIso2 ?? null, q),
    enabled: active,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
  return { ...result, active, pending: query.trim() !== q };
};

/** Language typeahead. An empty query returns the curated popular list. */
export const useLanguageSearch = (query: string) => {
  const q = useDebouncedValue(query.trim());
  const result = useQuery({
    queryKey: ['ref', 'languages', q],
    queryFn: () => searchLanguages(q),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
  return { ...result, pending: query.trim() !== q };
};
