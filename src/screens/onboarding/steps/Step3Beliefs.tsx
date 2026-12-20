// Step 3 — Where you stand: belief, family belief, goals, relationship
// type, mother tongue, languages spoken.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { typography } from '@/theme';
import { LanguagePicker } from '@/components/common/ReferencePicker';
import { ChipGroup } from '@/components/common/ChipGroup';
import { useOnboardingStore } from '@/store/onboardingStore';
import { BELIEFS, FAMILY_BELIEFS, GOALS, REL_TYPES } from '@/data/referenceData';

export const Step3Beliefs: React.FC = () => {
  const draft = useOnboardingStore();
  return (
    <View>
      <Text style={typography.sizes.eyebrow}>Beliefs &amp; intentions</Text>
      <Text style={[typography.sizes.h1, { marginTop: 8, marginBottom: 6 }]}>Where you stand</Text>
      <Text style={[typography.sizes.bodyMedium, { marginBottom: 20 }]}>
        This is the one thing everyone here has in common. It shows on your card.
      </Text>

      <Text style={[typography.sizes.label, { marginBottom: 9 }]}>I identify as</Text>
      <ChipGroup options={BELIEFS} value={draft.belief} onChange={(v) => draft.set('belief', v as any)} variant="ink" />

      <Text style={styles.labelWithNote}>
        My family's beliefs <Text style={styles.note}>— shown only on your full profile</Text>
      </Text>
      <ChipGroup options={FAMILY_BELIEFS} value={draft.familyBelief} onChange={(v) => draft.set('familyBelief', v as any)} variant="ink" />

      <Text style={styles.labelWithNote}>
        Looking for <Text style={styles.note}>(up to 3)</Text>
      </Text>
      <ChipGroup options={GOALS} value={draft.relationshipGoals} onChange={(v) => draft.set('relationshipGoals', v as any)} multi max={3} variant="yellow" />

      <Text style={[typography.sizes.label, { marginTop: 22, marginBottom: 9 }]}>Relationship type</Text>
      <ChipGroup options={REL_TYPES} value={draft.relationshipType} onChange={(v) => draft.set('relationshipType', v as any)} variant="ink" />

      <Text style={[typography.sizes.label, { marginTop: 22, marginBottom: 7 }]}>Mother tongue</Text>
      <LanguagePicker value={draft.motherTongue} onChange={(v) => draft.set('motherTongue', v as string)} placeholder="Search mother tongue" />

      <Text style={[typography.sizes.label, { marginTop: 22, marginBottom: 7 }]}>Languages you speak</Text>
      <LanguagePicker multi value={draft.languages} onChange={(v) => draft.set('languages', v as string[])} placeholder="Search language" />
    </View>
  );
};

const styles = StyleSheet.create({
  labelWithNote: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, marginTop: 22, marginBottom: 9 },
  note: { fontFamily: 'Nunito_600SemiBold', color: '#6E6A5C' },
});

export default Step3Beliefs;
