// OnboardingHeader — back button + progress bar + "N of 7" step counter,
// shared by every onboarding step per SoulMate.dc.html.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { colors, radius } from '@/theme';

interface OnboardingHeaderProps {
  step: number; // 0-indexed
  totalSteps: number; // 7 (or 6 in edit mode)
  onBack?: () => void;
  showBack?: boolean;
}

export const OnboardingHeader: React.FC<OnboardingHeaderProps> = ({
  step,
  totalSteps,
  onBack,
  showBack = true,
}) => {
  const progress = Math.min(1, (step + 1) / totalSteps);

  return (
    <View style={styles.row}>
      {showBack ? (
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.8}>
          <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="15 5 8 12 15 19" />
          </Svg>
        </TouchableOpacity>
      ) : (
        <View style={styles.backBtn} />
      )}
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
      <Text style={styles.count}>{step + 1} of {totalSteps}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: '#EFEBE0',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.green,
  },
  count: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11.5,
    color: colors.muted,
  },
});

export default OnboardingHeader;
