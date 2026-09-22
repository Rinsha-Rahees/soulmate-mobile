// Step 3 — Where you stand: belief, family belief, goals, relationship
// type, mother tongue, languages spoken.
import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { typography } from '@/theme';
import { SearchField } from '@/components/common/SearchField';
import { ChipGroup } from '@/components/common/ChipGroup';
import { useOnboardingStore } from '@/store/onboardingStore';
import { BELIEFS, FAMILY_BELIEFS, GOALS, REL_TYPES, TONGUES, LANGUAGES } from '@/data/referenceData';

export const Step3Beliefs: React.FC = () => {
  const draft = useOnboardingStore();
  const [tongueSearch, setTongueSearch] = useState('');
  const [langSearch, setLangSearch] = useState('');

  const tongueMatches = useMemo(() => {
    const q = tongueSearch.trim().toLowerCase();
    return TONGUES.filter((l) => l.toLowerCase().includes(q)).slice(0, 7);
  }, [tongueSearch]);

  const langMatches = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    return LANGUAGES.filter((l) => l.toLowerCase().includes(q));
  }, [langSearch]);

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
      <View style={{ marginBottom: 10 }}>
        <SearchField value={tongueSearch} onChangeText={setTongueSearch} placeholder="Search mother tongue" />
      </View>
      <ChipGroup options={tongueMatches} value={draft.motherTongue} onChange={(v) => draft.set('motherTongue', v as string)} variant="ink" />
      {tongueMatches.length === 0 && <Text style={styles.empty}>No language matches that.</Text>}

      <Text style={[typography.sizes.label, { marginTop: 22, marginBottom: 7 }]}>Languages you speak</Text>
      <View style={{ marginBottom: 10 }}>
        <SearchField value={langSearch} onChangeText={setLangSearch} placeholder="Search language" />
      </View>
      <ChipGroup options={langMatches} value={draft.languages} onChange={(v) => draft.set('languages', v as any)} multi variant="yellow" />
    </View>
  );
};

const styles = StyleSheet.create({
  labelWithNote: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, marginTop: 22, marginBottom: 9 },
  note: { fontFamily: 'Nunito_600SemiBold', color: '#6E6A5C' },
  empty: { ...typography.sizes.small, marginTop: 4 },
});

export default Step3Beliefs;
