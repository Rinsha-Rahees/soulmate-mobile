// FilterSheet — Discover's "Filters" bottom sheet. Matches
// SoulMate.dc.html's showFilter markup: chip groups per facet (leave a
// group empty to keep it open, multi-select where it applies) plus range
// controls for height, distance, and age. Chip option sets use the app's
// own reference-data lists (referenceData.ts) rather than the design's
// literal arrays, since those don't fully match this app's own value types
// (e.g. the design's smoke/drink chip lists are missing values, and its
// "Show me" labels ('Women'/'Men') don't match the GenderPreference type
// already used everywhere else in onboarding).
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Slider from '@react-native-community/slider';
import { colors, radius } from '@/theme';
import { BottomSheet } from '@/components/common/BottomSheet';
import { useFilterStore, FILTER_BOUNDS } from '@/store/filterStore';
import {
  CITIES, GENDER_PREFS, REL_TYPES, TONGUES, LANGUAGES, EDUCATION,
  MARITAL, SMOKE, DRINK, INCOME, BELIEFS, GOALS, cmToFt,
} from '@/data/referenceData';
import { DiscoveryFilters } from '@/types';

interface FilterSheetProps {
  visible: boolean;
  onClose: () => void;
}

type ArrayKey = {
  [K in keyof DiscoveryFilters]: DiscoveryFilters[K] extends unknown[] ? K : never;
}[keyof DiscoveryFilters];

const ChipGroup: React.FC<{
  label: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
}> = ({ label, options, selected, onToggle }) => (
  <View style={{ marginTop: 20 }}>
    <Text style={styles.groupLabel}>{label}</Text>
    <View style={styles.chipRow}>
      {options.map((opt) => {
        const isSelected = selected.includes(opt);
        return (
          <TouchableOpacity
            key={opt}
            style={[styles.chip, isSelected && styles.chipSelected]}
            onPress={() => onToggle(opt)}
            activeOpacity={0.85}
          >
            <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{opt}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  </View>
);

export const FilterSheet: React.FC<FilterSheetProps> = ({ visible, onClose }) => {
  const filters = useFilterStore((s) => s.filters);
  const toggle = useFilterStore((s) => s.toggle);
  const setHeightMin = useFilterStore((s) => s.setHeightMin);
  const setHeightMax = useFilterStore((s) => s.setHeightMax);
  const setAgeMin = useFilterStore((s) => s.setAgeMin);
  const setAgeMax = useFilterStore((s) => s.setAgeMax);
  const setDistanceKm = useFilterStore((s) => s.setDistanceKm);
  const reset = useFilterStore((s) => s.reset);

  const onToggle = (key: ArrayKey, max?: number) => (value: string) => toggle(key, value, max);

  return (
    <BottomSheet visible={visible} onClose={onClose} scroll maxHeightPct={0.86}>
      <Text style={styles.title}>Filters</Text>

      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionHeaderText}>Partner filter</Text>
        <View style={styles.sectionRule} />
      </View>
      <Text style={styles.helper}>Leave a group empty to keep it open. Pick more than one where it applies.</Text>

      <ChipGroup label="Location" options={CITIES} selected={filters.location} onToggle={onToggle('location')} />

      <View style={{ marginTop: 20 }}>
        <Text style={styles.groupLabel}>
          Height <Text style={styles.groupLabelMuted}>— {cmToFt(filters.heightMin)}–{cmToFt(filters.heightMax)} · {filters.heightMin}–{filters.heightMax} cm</Text>
        </Text>
        <Slider
          minimumValue={FILTER_BOUNDS.heightMin}
          maximumValue={FILTER_BOUNDS.heightMax}
          step={1}
          value={filters.heightMin}
          onValueChange={setHeightMin}
          minimumTrackTintColor={colors.green}
          maximumTrackTintColor={colors.line}
          thumbTintColor={colors.green}
        />
        <Slider
          minimumValue={FILTER_BOUNDS.heightMin}
          maximumValue={FILTER_BOUNDS.heightMax}
          step={1}
          value={filters.heightMax}
          onValueChange={setHeightMax}
          minimumTrackTintColor={colors.green}
          maximumTrackTintColor={colors.line}
          thumbTintColor={colors.green}
          style={{ marginTop: 4 }}
        />
      </View>

      <ChipGroup label="Show me" options={GENDER_PREFS} selected={filters.showMe} onToggle={onToggle('showMe')} />
      <ChipGroup label="Relationship type" options={REL_TYPES} selected={filters.relationshipType} onToggle={onToggle('relationshipType')} />
      <ChipGroup label="Mother tongue" options={TONGUES} selected={filters.motherTongue} onToggle={onToggle('motherTongue')} />
      <ChipGroup label="Languages spoken" options={LANGUAGES} selected={filters.languages} onToggle={onToggle('languages')} />
      <ChipGroup label="Education" options={EDUCATION} selected={filters.education} onToggle={onToggle('education')} />
      <ChipGroup label="Marital status" options={MARITAL} selected={filters.maritalStatus} onToggle={onToggle('maritalStatus')} />
      <ChipGroup label="Smoke" options={SMOKE} selected={filters.smoke} onToggle={onToggle('smoke')} />
      <ChipGroup label="Drink" options={DRINK} selected={filters.drink} onToggle={onToggle('drink')} />
      <ChipGroup label="Monthly income" options={INCOME} selected={filters.monthlyIncome} onToggle={onToggle('monthlyIncome')} />

      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionHeaderText}>Beliefs & reach</Text>
        <View style={styles.sectionRule} />
      </View>

      <ChipGroup label="Belief" options={BELIEFS} selected={filters.belief} onToggle={onToggle('belief')} />
      <ChipGroup label="Looking for" options={GOALS} selected={filters.goals} onToggle={onToggle('goals', 3)} />

      <View style={{ marginTop: 20 }}>
        <Text style={styles.groupLabel}>
          Distance <Text style={styles.groupLabelMuted}>— within {filters.distanceKm} km</Text>
        </Text>
        <Slider
          minimumValue={FILTER_BOUNDS.distanceMin}
          maximumValue={FILTER_BOUNDS.distanceMax}
          step={1}
          value={filters.distanceKm}
          onValueChange={setDistanceKm}
          minimumTrackTintColor={colors.green}
          maximumTrackTintColor={colors.line}
          thumbTintColor={colors.green}
        />
        <Text style={styles.distanceNote}>Distance needs your location, which SoulMate doesn't collect yet — this doesn't narrow results. Use Location above for city-based reach.</Text>
      </View>

      <View style={{ marginTop: 16 }}>
        <Text style={styles.groupLabel}>
          Age <Text style={styles.groupLabelMuted}>— {filters.ageMin} to {filters.ageMax}</Text>
        </Text>
        <Slider
          minimumValue={FILTER_BOUNDS.ageMin}
          maximumValue={FILTER_BOUNDS.ageMax}
          step={1}
          value={filters.ageMin}
          onValueChange={setAgeMin}
          minimumTrackTintColor={colors.green}
          maximumTrackTintColor={colors.line}
          thumbTintColor={colors.green}
        />
        <Slider
          minimumValue={FILTER_BOUNDS.ageMin}
          maximumValue={FILTER_BOUNDS.ageMax}
          step={1}
          value={filters.ageMax}
          onValueChange={setAgeMax}
          minimumTrackTintColor={colors.green}
          maximumTrackTintColor={colors.line}
          thumbTintColor={colors.green}
          style={{ marginTop: 4 }}
        />
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity style={styles.resetBtn} onPress={reset} activeOpacity={0.85}>
          <Text style={styles.resetText}>Reset</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.showBtn} onPress={onClose} activeOpacity={0.85}>
          <Text style={styles.showText}>Show profiles</Text>
        </TouchableOpacity>
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  title: { fontFamily: 'Nunito_900Black', fontSize: 21, letterSpacing: -0.3, color: colors.ink, marginBottom: 16 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20 },
  sectionHeaderText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.green },
  sectionRule: { flex: 1, height: 1.5, backgroundColor: colors.lineLight },
  helper: { fontFamily: 'Nunito_600SemiBold', fontSize: 12.5, color: colors.muted, marginTop: 8, lineHeight: 18 },
  groupLabel: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, color: colors.ink, marginBottom: 9 },
  groupLabelMuted: { fontFamily: 'Nunito_600SemiBold', color: colors.muted },
  distanceNote: { fontFamily: 'Nunito_600SemiBold', fontSize: 11.5, color: colors.mutedLight, marginTop: 8, lineHeight: 16 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: radius.pill, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.white, paddingHorizontal: 15, paddingVertical: 10 },
  chipSelected: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13.5, color: colors.ink },
  chipTextSelected: { color: colors.paper },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 24 },
  resetBtn: { height: 52, borderRadius: 26, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  resetText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 14, color: colors.muted },
  showBtn: { flex: 1, height: 52, borderRadius: 26, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
  showText: { fontFamily: 'Nunito_900Black', fontSize: 15, color: colors.ink },
});

export default FilterSheet;
