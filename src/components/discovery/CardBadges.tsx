// CardBadges — belief pill + match% pill shown top-of-card on both the
// Stack card and the Detail hero.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, radius } from '@/theme';

export const BeliefBadge: React.FC<{ belief: string; onDark?: boolean }> = ({ belief }) => (
  <View style={styles.beliefBadge}>
    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke={colors.paper} strokeWidth={2.6} strokeLinecap="round">
      <Circle cx={12} cy={12} r={9} />
      <Path d="M8.5 12h7" />
    </Svg>
    <Text style={styles.beliefText}>{belief}</Text>
  </View>
);

export const MatchBadge: React.FC<{ percent: number }> = ({ percent }) => (
  <View style={styles.matchBadge}>
    <Text style={styles.matchText}>{percent}% aligned</Text>
  </View>
);

const styles = StyleSheet.create({
  beliefBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.green,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  beliefText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 11, color: colors.paper },
  matchBadge: {
    backgroundColor: colors.yellow,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  matchText: { fontFamily: 'Nunito_900Black', fontSize: 12, color: colors.ink },
});

export default { BeliefBadge, MatchBadge };
