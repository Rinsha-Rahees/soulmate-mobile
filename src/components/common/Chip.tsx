// Chip — the pill-shaped multi/single-select control used throughout onboarding
// and filters. Two visual variants match the prototype's chip() / chipY() helpers:
//   variant="ink"    -> selected = black fill / white text (single-select fields)
//   variant="yellow" -> selected = yellow fill / black text (multi-select fields)
import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { colors, typography, radius } from '@/theme';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  variant?: 'ink' | 'yellow';
}

export const Chip: React.FC<ChipProps> = ({ label, selected, onPress, variant = 'ink' }) => {
  const selectedBg = variant === 'yellow' ? colors.yellow : colors.ink;
  const selectedText = variant === 'yellow' ? colors.ink : colors.paper;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[
        styles.base,
        {
          backgroundColor: selected ? selectedBg : colors.white,
          borderColor: selected ? colors.ink : colors.line,
        },
      ]}
    >
      <Text style={[typography.sizes.chip, { color: selected ? selectedText : colors.ink }]}>{label}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 2,
    minHeight: 44,
    justifyContent: 'center',
  },
});

export default Chip;
