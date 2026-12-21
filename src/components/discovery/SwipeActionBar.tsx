// SwipeActionBar — Pass / Compliment / Like row shown under the stack card,
// and reused (visually) as the floating bar on Detail.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';
import { colors } from '@/theme';

interface SwipeActionBarProps {
  onPass: () => void;
  onCompliment: () => void;
  onLike: () => void;
  large?: boolean;
}

export const SwipeActionBar: React.FC<SwipeActionBarProps> = ({ onPass, onCompliment, onLike, large = true }) => {
  const passSize = large ? 58 : 56;
  const likeSize = large ? 66 : 62;

  return (
    <View style={styles.row}>
      <TouchableOpacity style={[styles.circleBtn, { width: passSize, height: passSize, borderRadius: passSize / 2 }]} onPress={onPass} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="Pass on profile">
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={2.8} strokeLinecap="round">
          <Line x1={6} y1={6} x2={18} y2={18} />
          <Line x1={18} y1={6} x2={6} y2={18} />
        </Svg>
      </TouchableOpacity>

      <TouchableOpacity style={styles.complimentBtn} onPress={onCompliment} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="Send a compliment">
        <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke={colors.paper} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </Svg>
        <Text style={styles.complimentText}>Compliment</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.likeBtn, { width: likeSize, height: likeSize, borderRadius: likeSize / 2 }]} onPress={onLike} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="Like profile">
        <Svg width={29} height={29} viewBox="0 0 24 24" fill={colors.ink}>
          <Path d="M12 21s-8-4.8-8-10.4A4.6 4.6 0 0 1 12 7.4 4.6 4.6 0 0 1 20 10.6C20 16.2 12 21 12 21z" />
        </Svg>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  circleBtn: {
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  complimentBtn: {
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.green,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
  },
  complimentText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13.5, color: colors.paper },
  likeBtn: {
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default SwipeActionBar;
