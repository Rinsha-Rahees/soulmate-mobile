// ChipGroup — wraps a list of Chip options with single- or multi-select logic
// and an optional max-selection cap (e.g. "Looking for — up to 3").
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Chip } from './Chip';

interface ChipGroupProps {
  options: string[];
  value: string | string[];
  onChange: (value: string | string[]) => void;
  multi?: boolean;
  max?: number;
  variant?: 'ink' | 'yellow';
}

export const ChipGroup: React.FC<ChipGroupProps> = ({
  options,
  value,
  onChange,
  multi = false,
  max,
  variant,
}) => {
  const selectedList = Array.isArray(value) ? value : value ? [value] : [];

  const handlePress = (label: string) => {
    if (!multi) {
      onChange(label);
      return;
    }
    const list = Array.isArray(value) ? value : [];
    if (list.includes(label)) {
      onChange(list.filter((v) => v !== label));
      return;
    }
    if (max && list.length >= max) return;
    onChange([...list, label]);
  };

  return (
    <View style={styles.wrap}>
      {options.map((label) => (
        <Chip
          key={label}
          label={label}
          selected={selectedList.includes(label)}
          onPress={() => handlePress(label)}
          variant={variant ?? (multi ? 'yellow' : 'ink')}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});

export default ChipGroup;
