// Step 2 — Place and height: country/city search+chips, height ruler wheel.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { typography } from '@/theme';
import { CountryPicker, CityPicker } from '@/components/common/ReferencePicker';
import { HeightWheel } from '@/components/onboarding/HeightWheel';
import { useOnboardingStore } from '@/store/onboardingStore';

export const Step2PlaceHeight: React.FC = () => {
  const draft = useOnboardingStore();

  return (
    <View>
      <Text style={typography.sizes.eyebrow}>Where &amp; how tall</Text>
      <Text style={[typography.sizes.h1, { marginTop: 8, marginBottom: 18 }]}>Place and height</Text>

      <Text style={[typography.sizes.label, { marginBottom: 7 }]}>Country</Text>
      <CountryPicker
        value={draft.country}
        onChange={(v) => {
          if (v === draft.country) return;
          draft.set('country', v);
          draft.set('city', ''); // a city belongs to its country — pick again
        }}
      />

      <Text style={[typography.sizes.label, { marginTop: 20, marginBottom: 7 }]}>City</Text>
      <CityPicker country={draft.country} value={draft.city} onChange={(v) => draft.set('city', v as string)} />

      <Text style={[typography.sizes.label, { marginTop: 24, marginBottom: 9 }]}>Height</Text>
      <HeightWheel value={draft.heightCm} onChange={(cm) => draft.set('heightCm', cm)} />
      <Text style={styles.helper}>Scroll the ruler — it clicks as it passes each centimetre.</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  helper: { ...typography.sizes.tiny, marginTop: 9 },
});

export default Step2PlaceHeight;
