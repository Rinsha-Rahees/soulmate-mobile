// Step 1 — The basics: name, DOB, gender, "show me" preference.
// Renders a locked/read-only variant when reached via Profile → Edit.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Path } from 'react-native-svg';
import { colors, typography, radius } from '@/theme';
import { TextInput } from '@/components/common/TextInput';
import { ChipGroup } from '@/components/common/ChipGroup';
import { useOnboardingStore } from '@/store/onboardingStore';
import { GENDERS, GENDER_PREFS } from '@/data/referenceData';
import { getAgeFromDateParts } from '@/utils/onboardingValidation';

const calcAgeLine = (year: string, month: string, day: string): string => {
  if (year.length === 4 && month && day) {
    const age = getAgeFromDateParts(year, month, day);
    if (age === null) return 'Enter a valid date of birth';
    if (age < 18) return 'You must be at least 18 years old to join';
    return `You will show as ${age}`;
  }
  return 'Age is calculated from this and shown on your profile';
};

const LockField: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={{ marginBottom: 4 }}>
    <Text style={typography.sizes.label}>{label}</Text>
    <View style={styles.lockRow}>
      <Text style={styles.lockValue}>{value}</Text>
      <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke={colors.mutedLight} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        <Rect x={4.5} y={10.5} width={15} height={9.5} rx={2.5} />
        <Path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
      </Svg>
    </View>
  </View>
);

export const Step1Basics: React.FC = () => {
  const draft = useOnboardingStore();

  return (
    <View>
      <Text style={typography.sizes.eyebrow}>About you</Text>
      <Text style={[typography.sizes.h1, { marginTop: 8, marginBottom: 20 }]}>The basics</Text>

      {draft.editing ? (
        <View>
          <View style={styles.lockNotice}>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.muted} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
              <Rect x={4.5} y={10.5} width={15} height={9.5} rx={2.5} />
              <Path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
            </Svg>
            <Text style={styles.lockNoticeText}>
              Name and date of birth are locked once your profile is live. Contact support to change them.
            </Text>
          </View>
          <LockField label="Full name" value={draft.name || '—'} />
          <LockField label="Date of birth" value={draft.dobYear ? `${draft.dobDay} / ${draft.dobMonth} / ${draft.dobYear}` : '—'} />
        </View>
      ) : (
        <View>
          <TextInput label="Full name" value={draft.name} onChangeText={(v) => draft.set('name', v)} placeholder="Ravi" />
          <Text style={[typography.sizes.label, { marginTop: 20, marginBottom: 7 }]}>Date of birth</Text>
          <View style={styles.dobRow}>
            <View style={{ flex: 1 }}>
              <TextInput value={draft.dobDay} onChangeText={(v) => draft.set('dobDay', v.replace(/\D/g, '').slice(0, 2))} placeholder="DD" keyboardType="number-pad" style={styles.dobInput} />
            </View>
            <View style={{ flex: 1 }}>
              <TextInput value={draft.dobMonth} onChangeText={(v) => draft.set('dobMonth', v.replace(/\D/g, '').slice(0, 2))} placeholder="MM" keyboardType="number-pad" style={styles.dobInput} />
            </View>
            <View style={{ flex: 1.3 }}>
              <TextInput value={draft.dobYear} onChangeText={(v) => draft.set('dobYear', v.replace(/\D/g, '').slice(0, 4))} placeholder="YYYY" keyboardType="number-pad" style={styles.dobInput} />
            </View>
          </View>
          <Text style={styles.helper}>{calcAgeLine(draft.dobYear, draft.dobMonth, draft.dobDay)}</Text>
        </View>
      )}

      <Text style={[typography.sizes.label, { marginTop: 22, marginBottom: 9 }]}>I am</Text>
      <ChipGroup options={GENDERS} value={draft.gender} onChange={(v) => draft.set('gender', v as any)} variant="ink" />

      <Text style={[typography.sizes.label, { marginTop: 22, marginBottom: 9 }]}>Show me</Text>
      <ChipGroup options={GENDER_PREFS} value={draft.showMe} onChange={(v) => draft.set('showMe', v as any)} multi variant="yellow" />
    </View>
  );
};

const styles = StyleSheet.create({
  dobRow: { flexDirection: 'row', gap: 9 },
  dobInput: { textAlign: 'center', fontFamily: 'Nunito_800ExtraBold', fontSize: 16 },
  helper: { ...typography.sizes.small, marginTop: 9 },
  lockNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    marginBottom: 16,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#EFEBE0',
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  lockNoticeText: { flex: 1, ...typography.sizes.small, lineHeight: 18 },
  lockRow: {
    height: 52,
    borderRadius: radius.input,
    borderWidth: 2,
    borderColor: '#EAE5D8',
    backgroundColor: '#F4F1E7',
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lockValue: { fontFamily: 'Nunito_700Bold', fontSize: 15, color: colors.muted },
});

export default Step1Basics;
