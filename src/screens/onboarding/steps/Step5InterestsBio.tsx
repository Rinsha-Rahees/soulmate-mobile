// Step 5 — Interests, bio: pick exactly 5 interests, write an "About me".
import React from 'react';
import { View, Text, StyleSheet, TextInput as RNTextInput } from 'react-native';
import { colors, typography } from '@/theme';
import { ChipGroup } from '@/components/common/ChipGroup';
import { useOnboardingStore } from '@/store/onboardingStore';
import { INTERESTS } from '@/data/referenceData';

export const Step5InterestsBio: React.FC = () => {
  const draft = useOnboardingStore();

  return (
    <View>
      <Text style={typography.sizes.eyebrow}>You, in public</Text>
      <Text style={[typography.sizes.h1, { marginTop: 8, marginBottom: 18 }]}>Interests, photos, bio</Text>

      <View style={styles.interestHeader}>
        <Text style={typography.sizes.label}>Pick 5 interests</Text>
        <Text style={styles.count}>{draft.interests.length} / 5</Text>
      </View>
      <ChipGroup options={INTERESTS} value={draft.interests} onChange={(v) => draft.set('interests', v as any)} multi max={5} variant="yellow" />

      <Text style={[typography.sizes.label, { marginTop: 22, marginBottom: 9 }]}>About me</Text>
      <RNTextInput
        value={draft.bio}
        onChangeText={(v) => draft.set('bio', v)}
        placeholder="What you left behind, what you kept, and what you're after."
        placeholderTextColor={colors.mutedLight}
        multiline
        numberOfLines={4}
        style={styles.bio}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  interestHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 9 },
  count: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, color: colors.green },
  bio: {
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.white,
    padding: 15,
    minHeight: 100,
    textAlignVertical: 'top',
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 14.5,
    lineHeight: 21,
    color: colors.ink,
  },
});

export default Step5InterestsBio;
