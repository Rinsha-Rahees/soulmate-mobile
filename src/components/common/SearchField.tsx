// SearchField — the search-icon input used to filter country/city/language
// chip lists throughout onboarding.
import React from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { colors, radius } from '@/theme';

interface SearchFieldProps {
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
}

export const SearchField: React.FC<SearchFieldProps> = ({ value, onChangeText, placeholder }) => {
  return (
    <View style={styles.wrap}>
      <View style={styles.iconWrap} pointerEvents="none">
        <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke={colors.muted} strokeWidth={2.4} strokeLinecap="round">
          <Circle cx={11} cy={11} r={7} />
          <Line x1={16.5} y1={16.5} x2={21} y2={21} />
        </Svg>
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedLight}
        style={styles.input}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    justifyContent: 'center',
  },
  iconWrap: {
    position: 'absolute',
    left: 15,
    zIndex: 1,
  },
  input: {
    height: 46,
    borderRadius: radius.input,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.white,
    paddingLeft: 42,
    paddingRight: 15,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 14,
    color: colors.ink,
  },
});

export default SearchField;
