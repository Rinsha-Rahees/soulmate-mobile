// ReferencePicker — searchable chip pickers backed by the Supabase ref_*
// tables: CountryPicker, CityPicker, LanguagePicker. Each is single- or
// multi-select, shows the current selection as chips, and runs a debounced
// server-side search for the rest (cities: ~148k rows, languages: ~7k — far
// too many to render as chips up front).
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { colors, typography } from '@/theme';
import { SearchField } from './SearchField';
import { Chip } from './Chip';
import { useCountries, useCitySearch, useLanguageSearch } from '@/hooks/useReference';

interface PickerOption {
  value: string;
  sublabel?: string;
}

interface PickerListProps {
  multi?: boolean;
  max?: number;
  value: string | string[];
  onChange: (value: string | string[]) => void;
  placeholder: string;
  query: string;
  onQueryChange: (q: string) => void;
  options: PickerOption[];
  isLoading: boolean;
  error?: string | null;
  onRetry?: () => void;
  /** Shown while there's nothing to list (e.g. "Type at least 2 letters…"). */
  hint?: string;
  /** Shown when a search ran and matched nothing. */
  emptyText: string;
  searched: boolean;
  variant?: 'ink' | 'yellow';
}

const PickerList: React.FC<PickerListProps> = ({
  multi, max, value, onChange, placeholder, query, onQueryChange, options, isLoading, error, onRetry,
  hint, emptyText, searched, variant,
}) => {
  const selected = Array.isArray(value) ? value : value ? [value] : [];
  const chipVariant = variant ?? (multi ? 'yellow' : 'ink');

  const results = useMemo(() => {
    const seen = new Set<string>(selected);
    return options.filter((o) => (seen.has(o.value) ? false : (seen.add(o.value), true)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options, selected.join('|')]);

  const select = (v: string) => {
    if (multi) {
      const list = Array.isArray(value) ? value : [];
      if (list.includes(v)) return;
      if (max && list.length >= max) return;
      onChange([...list, v]);
    } else {
      onChange(v);
    }
    onQueryChange('');
  };

  const unselect = (v: string) => {
    if (multi) onChange((Array.isArray(value) ? value : []).filter((x) => x !== v));
  };

  const atMax = !!multi && !!max && selected.length >= max;

  return (
    <View>
      <View style={{ marginBottom: 10 }}>
        <SearchField value={query} onChangeText={onQueryChange} placeholder={placeholder} />
      </View>

      {selected.length > 0 && (
        <View style={styles.wrap}>
          {selected.map((v) => (
            <Chip
              key={`sel-${v}`}
              label={multi ? `${v}  ×` : v}
              selected
              onPress={() => unselect(v)}
              variant={chipVariant}
            />
          ))}
        </View>
      )}

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          {!!onRetry && (
            <TouchableOpacity onPress={onRetry} activeOpacity={0.8}>
              <Text style={styles.retry}>Try again</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : isLoading ? (
        <ActivityIndicator color={colors.green} style={{ marginTop: 12, alignSelf: 'flex-start' }} />
      ) : results.length > 0 ? (
        <View style={[styles.wrap, selected.length > 0 && { marginTop: 10 }]}>
          {results.map((o) => (
            <Chip
              key={`${o.value}|${o.sublabel ?? ''}`}
              label={o.sublabel ? `${o.value} · ${o.sublabel}` : o.value}
              selected={false}
              onPress={() => select(o.value)}
              variant={chipVariant}
            />
          ))}
        </View>
      ) : searched ? (
        <Text style={styles.hint}>{emptyText}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}

      {atMax && <Text style={styles.hint}>You've picked the maximum ({max}). Tap one above to swap it.</Text>}
    </View>
  );
};

// ---------------------------------------------------------------- Country
export const CountryPicker: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => {
  const [query, setQuery] = useState('');
  const countries = useCountries();

  const options = useMemo<PickerOption[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q || !countries.data?.success || !countries.data.data) return [];
    return countries.data.data
      .filter((c) => c.name.toLowerCase().includes(q))
      .sort((a, b) => Number(b.name.toLowerCase().startsWith(q)) - Number(a.name.toLowerCase().startsWith(q)))
      .slice(0, 12)
      .map((c) => ({ value: c.name }));
  }, [query, countries.data]);

  const loadError = countries.data && !countries.data.success ? countries.data.error : countries.error ? String(countries.error) : null;

  return (
    <PickerList
      value={value}
      onChange={(v) => onChange(v as string)}
      placeholder="Search country"
      query={query}
      onQueryChange={setQuery}
      options={options}
      isLoading={countries.isLoading}
      error={loadError}
      onRetry={() => countries.refetch()}
      hint="Search to change your country."
      emptyText="No country matches that."
      searched={query.trim().length > 0}
    />
  );
};

// ------------------------------------------------------------------- City
interface CityPickerProps {
  /** Country *name* the city must belong to. Omit/null to search every country (Discover filters). */
  country?: string | null;
  value: string | string[];
  onChange: (v: string | string[]) => void;
  multi?: boolean;
  max?: number;
}

export const CityPicker: React.FC<CityPickerProps> = ({ country, value, onChange, multi, max }) => {
  const [query, setQuery] = useState('');
  const countries = useCountries();

  const scoped = country !== undefined && country !== null;
  // Scoped: wait for the countries list to resolve the name → ISO code
  // (undefined = not ready, so the search stays off). Unscoped: null = all countries.
  const iso2 = scoped ? countries.data?.data?.find((c) => c.name === country)?.iso2 : null;
  const countryUnknown = scoped && !!countries.data?.success && !iso2;

  const cities = useCitySearch(iso2, query, !countryUnknown);

  const options = useMemo<PickerOption[]>(() => {
    const rows = cities.data?.success ? cities.data.data || [] : [];
    return rows.map((c) => ({
      value: c.name,
      sublabel: [c.stateName, scoped ? null : c.countryName].filter(Boolean).join(', ') || undefined,
    }));
  }, [cities.data, scoped]);

  const countriesError = countries.data && !countries.data.success ? countries.data.error : null;
  const searchError = cities.data && !cities.data.success ? cities.data.error : cities.error ? String(cities.error) : null;
  const error = countriesError || searchError || (countryUnknown ? 'Pick a country first, then search for your city.' : null);

  const q = query.trim();
  return (
    <PickerList
      multi={multi}
      max={max}
      value={value}
      onChange={onChange}
      placeholder={scoped ? `Search city in ${country}` : 'Search city'}
      query={query}
      onQueryChange={setQuery}
      options={options}
      isLoading={countries.isLoading || (cities.active && (cities.isFetching || cities.pending) && options.length === 0)}
      error={error}
      onRetry={() => (countriesError ? countries.refetch() : cities.refetch())}
      hint={q.length < 2 ? 'Type at least 2 letters to search cities.' : undefined}
      emptyText="No city matches that. Check the spelling, or the country above."
      searched={cities.active && !cities.isFetching && !cities.pending}
    />
  );
};

// --------------------------------------------------------------- Language
interface LanguagePickerProps {
  value: string | string[];
  onChange: (v: string | string[]) => void;
  multi?: boolean;
  max?: number;
  placeholder?: string;
}

export const LanguagePicker: React.FC<LanguagePickerProps> = ({ value, onChange, multi, max, placeholder }) => {
  const [query, setQuery] = useState('');
  const langs = useLanguageSearch(query);

  const options = useMemo<PickerOption[]>(
    () => (langs.data?.success ? (langs.data.data || []).map((l) => ({ value: l.name })) : []),
    [langs.data]
  );

  const error = langs.data && !langs.data.success ? langs.data.error : langs.error ? String(langs.error) : null;

  return (
    <PickerList
      multi={multi}
      max={max}
      value={value}
      onChange={onChange}
      placeholder={placeholder ?? 'Search language'}
      query={query}
      onQueryChange={setQuery}
      options={options}
      isLoading={langs.isLoading || (langs.pending && options.length === 0)}
      error={error}
      onRetry={() => langs.refetch()}
      emptyText="No language matches that."
      searched={query.trim().length > 0 && !langs.isFetching && !langs.pending}
    />
  );
};

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { ...typography.sizes.small, marginTop: 8 },
  errorBox: { marginTop: 4, padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: colors.error, backgroundColor: colors.white },
  errorText: { fontFamily: 'Nunito_600SemiBold', fontSize: 12.5, lineHeight: 18, color: colors.error },
  retry: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12.5, color: colors.green, marginTop: 8 },
});
