// OnboardingFooter — "Skip" + primary "Continue" pill CTA row, shared by
// every onboarding step.
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Button } from '@/components/common/Button';

interface OnboardingFooterProps {
  onSkip: () => void;
  onNext: () => void;
  skipLabel?: string;
  nextLabel?: string;
  nextDisabled?: boolean;
  nextLoading?: boolean;
  showSkip?: boolean;
}

export const OnboardingFooter: React.FC<OnboardingFooterProps> = ({
  onSkip,
  onNext,
  skipLabel = 'Skip',
  nextLabel = 'Continue',
  nextDisabled = false,
  nextLoading = false,
  showSkip = true,
}) => {
  return (
    <View style={styles.row}>
      {showSkip && <Button label={skipLabel} onPress={onSkip} variant="ghost" size="lg" />}
      <View style={{ flex: 1 }}>
        <Button
          label={nextLabel}
          onPress={onNext}
          variant="primary"
          size="lg"
          fullWidth
          disabled={nextDisabled}
          loading={nextLoading}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 10,
  },
});

export default OnboardingFooter;
