// Step 4 — The details people filter on: education, work, politics,
// marital status, kids, exercise/smoke/drink, income.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { typography } from '@/theme';
import { TextInput } from '@/components/common/TextInput';
import { ChipGroup } from '@/components/common/ChipGroup';
import { useOnboardingStore } from '@/store/onboardingStore';
import {
  EDUCATION, POLITICS, MARITAL, HAVE_KIDS, KIDS_PREF,
  EXERCISE, SMOKE, DRINK, INCOME,
} from '@/data/referenceData';

const SectionLabel: React.FC<{ children: React.ReactNode; note?: string }> = ({ children, note }) => (
  <Text style={styles.label}>
    {children}
    {note ? <Text style={styles.note}> {note}</Text> : null}
  </Text>
);

export const Step4LifeDetails: React.FC = () => {
  const draft = useOnboardingStore();

  return (
    <View>
      <Text style={typography.sizes.eyebrow}>Your life</Text>
      <Text style={[typography.sizes.h1, { marginTop: 8, marginBottom: 18 }]}>The details people filter on</Text>

      <SectionLabel>Education</SectionLabel>
      <ChipGroup options={EDUCATION} value={draft.education} onChange={(v) => draft.set('education', v as any)} variant="ink" />

      <View style={styles.textGroup}>
        <TextInput value={draft.school} onChangeText={(v) => draft.set('school', v)} placeholder="School / university" />
        <TextInput value={draft.work} onChangeText={(v) => draft.set('work', v)} placeholder="Work" />
      </View>

      <SectionLabel>Political view</SectionLabel>
      <ChipGroup options={POLITICS} value={draft.politicalView} onChange={(v) => draft.set('politicalView', v as any)} variant="ink" />

      <SectionLabel>Marital status</SectionLabel>
      <ChipGroup options={MARITAL} value={draft.maritalStatus} onChange={(v) => draft.set('maritalStatus', v as any)} variant="ink" />

      <SectionLabel>Kids</SectionLabel>
      <View style={{ gap: 8 }}>
        <ChipGroup options={HAVE_KIDS} value={draft.haveKids} onChange={(v) => draft.set('haveKids', v as any)} variant="ink" />
        <ChipGroup options={KIDS_PREF} value={draft.kidsPreference} onChange={(v) => draft.set('kidsPreference', v as any)} variant="ink" />
      </View>

      <SectionLabel>Exercise</SectionLabel>
      <ChipGroup options={EXERCISE} value={draft.exercise} onChange={(v) => draft.set('exercise', v as any)} variant="ink" />

      <SectionLabel>Smoke</SectionLabel>
      <ChipGroup options={SMOKE} value={draft.smoke} onChange={(v) => draft.set('smoke', v as any)} variant="ink" />

      <SectionLabel>Drink</SectionLabel>
      <ChipGroup options={DRINK} value={draft.drink} onChange={(v) => draft.set('drink', v as any)} variant="ink" />

      <SectionLabel note="(private by default)">Monthly income</SectionLabel>
      <ChipGroup options={INCOME} value={draft.monthlyIncome} onChange={(v) => draft.set('monthlyIncome', v as any)} variant="ink" />
    </View>
  );
};

const styles = StyleSheet.create({
  label: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, marginTop: 22, marginBottom: 9 },
  note: { fontFamily: 'Nunito_600SemiBold', color: '#6E6A5C' },
  textGroup: { gap: 10, marginTop: 18 },
});

export default Step4LifeDetails;
