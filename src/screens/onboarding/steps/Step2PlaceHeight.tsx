// Step 2 — Place and height: country/city search+chips, height ruler wheel.
import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { typography } from '@/theme';
import { SearchField } from '@/components/common/SearchField';
import { ChipGroup } from '@/components/common/ChipGroup';
import { HeightWheel } from '@/components/onboarding/HeightWheel';
import { useOnboardingStore } from '@/store/onboardingStore';
import { DIALS, CITIES } from '@/data/referenceData';

export const Step2PlaceHeight: React.FC = () => {
  const draft = useOnboardingStore();
  const [countrySearch, setCountrySearch] = useState('');
  const [citySearch, setCitySearch] = useState('');

  const countryMatches = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return DIALS.map(([n]) => n).filter((n) => n.toLowerCase().includes(q)).slice(0, 6);
  }, [countrySearch]);

  const cityMatches = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    return CITIES.filter((c) => c.toLowerCase().includes(q));
  }, [citySearch]);

  return (
    <View>
      <Text style={typography.sizes.eyebrow}>Where &amp; how tall</Text>
      <Text style={[typography.sizes.h1, { marginTop: 8, marginBottom: 18 }]}>Place and height</Text>

      <Text style={[typography.sizes.label, { marginBottom: 7 }]}>Country</Text>
      <View style={{ marginBottom: 10 }}>
        <SearchField value={countrySearch} onChangeText={setCountrySearch} placeholder="Search country" />
      </View>
      <ChipGroup options={countryMatches} value={draft.country} onChange={(v) => draft.set('country', v as string)} variant="ink" />
      {countryMatches.length === 0 && <Text style={styles.empty}>No country matches that.</Text>}

      <Text style={[typography.sizes.label, { marginTop: 20, marginBottom: 7 }]}>City</Text>
      <View style={{ marginBottom: 10 }}>
        <SearchField value={citySearch} onChangeText={setCitySearch} placeholder="Search city" />
      </View>
      <ChipGroup options={cityMatches} value={draft.city} onChange={(v) => draft.set('city', v as string)} variant="ink" />

      <Text style={[typography.sizes.label, { marginTop: 24, marginBottom: 9 }]}>Height</Text>
      <HeightWheel value={draft.heightCm} onChange={(cm) => draft.set('heightCm', cm)} />
      <Text style={styles.helper}>Scroll the ruler — it clicks as it passes each centimetre.</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  empty: { ...typography.sizes.small, marginTop: 4 },
  helper: { ...typography.sizes.tiny, marginTop: 9 },
});

export default Step2PlaceHeight;
