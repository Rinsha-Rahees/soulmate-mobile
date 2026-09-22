// DialCodeSheet — searchable country-code picker bottom sheet used by Step0Account.
import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { colors } from '@/theme';
import { BottomSheet } from '@/components/common/BottomSheet';
import { SearchField } from '@/components/common/SearchField';
import { DIALS } from '@/data/referenceData';

interface DialCodeSheetProps {
  visible: boolean;
  onClose: () => void;
  selectedIndex: number;
  onSelect: (index: number) => void;
}

export const DialCodeSheet: React.FC<DialCodeSheetProps> = ({ visible, onClose, selectedIndex, onSelect }) => {
  const [search, setSearch] = useState('');

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return DIALS;
    return DIALS.filter(
      ([name, code]) => name.toLowerCase().includes(q) || code.includes(q.replace(/^\+?/, '+')) || code.includes(q)
    );
  }, [search]);

  return (
    <BottomSheet visible={visible} onClose={onClose} scroll maxHeightPct={0.76}>
      <View style={styles.header}>
        <Text style={styles.title}>Country code</Text>
        <SearchField value={search} onChangeText={setSearch} placeholder="Search country or code" />
      </View>
      {matches.map(([name, code, flag]) => {
        const isSelected = DIALS[selectedIndex][0] === name;
        return (
          <TouchableOpacity
            key={name}
            style={styles.row}
            activeOpacity={0.7}
            onPress={() => {
              onSelect(DIALS.findIndex((d) => d[0] === name));
              onClose();
            }}
          >
            <Text style={styles.flag}>{flag}</Text>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.code}>{code}</Text>
            {isSelected && (
              <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="20 6 9 17 4 12" />
              </Svg>
            )}
          </TouchableOpacity>
        );
      })}
      {matches.length === 0 && <Text style={styles.empty}>No country matches that.</Text>}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 22,
    paddingBottom: 12,
  },
  title: {
    fontFamily: 'Nunito_900Black',
    fontSize: 20,
    letterSpacing: -0.4,
    marginBottom: 12,
  },
  row: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: '#F0ECE1',
  },
  flag: { fontSize: 19 },
  name: { flex: 1, fontFamily: 'Nunito_700Bold', fontSize: 14.5, color: colors.ink },
  code: { fontFamily: 'Nunito_800ExtraBold', fontSize: 14.5, color: colors.muted },
  empty: { fontFamily: 'Nunito_600SemiBold', fontSize: 13.5, color: colors.muted, paddingVertical: 14 },
});

export default DialCodeSheet;
