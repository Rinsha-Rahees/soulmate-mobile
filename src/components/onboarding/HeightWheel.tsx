// HeightWheel — scrollable cm ruler (120-275cm) with cm/ft readout and
// +/- nudge buttons. Matches the wheel picker in SoulMate.dc.html step 2.
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Polyline } from 'react-native-svg';
import { colors } from '@/theme';
import { cmToFt } from '@/data/referenceData';

const ITEM_H = 36;
const MIN_CM = 120;
const MAX_CM = 275;
const VISIBLE_H = 260;

interface HeightWheelProps {
  value: number; // cm
  onChange: (cm: number) => void;
}

const clampCm = (cm: number) => Math.max(MIN_CM, Math.min(MAX_CM, cm));

export const HeightWheel: React.FC<HeightWheelProps> = ({ value, onChange }) => {
  const scrollRef = useRef<ScrollView>(null);
  const didInitialScroll = useRef(false);
  // `live` follows the ruler as it moves (readout + highlighted tick); the
  // parent's `value` is only updated once scrolling settles, so the whole
  // form isn't re-rendered on every tick.
  const [live, setLive] = useState(value);
  const lastCm = useRef(value);
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLive(value);
    lastCm.current = value;
  }, [value]);

  useEffect(() => () => { if (commitTimer.current) clearTimeout(commitTimer.current); }, []);

  const scrollToCm = (cm: number, animated = true) => {
    scrollRef.current?.scrollTo({ y: (cm - MIN_CM) * ITEM_H, animated });
  };

  const handleLayout = () => {
    if (didInitialScroll.current) return;
    didInitialScroll.current = true;
    requestAnimationFrame(() => scrollToCm(value, false));
  };

  // onScroll (not onMomentumScrollEnd): the momentum callback never fires on
  // web or for a slow drag that ends without a fling, which left the wheel
  // looking frozen. Track every scroll, then commit once it has been still
  // for a moment.
  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const cm = clampCm(MIN_CM + Math.round(e.nativeEvent.contentOffset.y / ITEM_H));
    if (cm !== lastCm.current) {
      lastCm.current = cm;
      setLive(cm);
      Haptics.selectionAsync().catch(() => {});
    }
    if (commitTimer.current) clearTimeout(commitTimer.current);
    commitTimer.current = setTimeout(() => {
      if (lastCm.current !== value) onChange(lastCm.current);
    }, 140);
  };

  const nudge = (delta: number) => {
    const cm = clampCm(live + delta);
    lastCm.current = cm;
    setLive(cm);
    scrollToCm(cm);
    onChange(cm);
    Haptics.selectionAsync().catch(() => {});
  };

  const ticks = [];
  for (let cm = MIN_CM; cm <= MAX_CM; cm++) {
    const isDecade = cm % 10 === 0;
    const isMajor = cm % 5 === 0;
    const width = isDecade ? 46 : isMajor ? 32 : 18;
    const isSelected = cm === live;
    ticks.push(
      <View key={cm} style={[styles.row, { opacity: Math.max(0.18, 1 - Math.abs(cm - live) * 0.16) }]}>
        <View style={[styles.tickBar, { width, height: isDecade ? 3 : 2, backgroundColor: isSelected ? colors.green : colors.ink }]} />
        <Text style={[styles.tickLabel, { color: isSelected ? colors.green : colors.muted }]}>
          {isDecade ? cm : ''}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.wheelFrame}>
      <View style={styles.selectedBand} pointerEvents="none" />
      <ScrollView
        ref={scrollRef}
        style={{ height: VISIBLE_H }}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        onLayout={handleLayout}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        nestedScrollEnabled
        contentContainerStyle={{ paddingVertical: (VISIBLE_H - ITEM_H) / 2 }}
      >
        {ticks}
      </ScrollView>

      <View style={styles.readout} pointerEvents="none">
        <Text style={styles.cmText}>{live} cm</Text>
        <Text style={styles.ftText}>{cmToFt(live)}</Text>
      </View>

      <View style={styles.nudgeUp}>
        <TouchableOpacity onPress={() => nudge(1)} style={styles.nudgeBtn} activeOpacity={0.8}>
          <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="6 15 12 9 18 15" />
          </Svg>
        </TouchableOpacity>
      </View>
      <View style={styles.nudgeDown}>
        <TouchableOpacity onPress={() => nudge(-1)} style={styles.nudgeBtn} activeOpacity={0.8}>
          <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="6 9 12 15 18 9" />
          </Svg>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wheelFrame: {
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.white,
    overflow: 'hidden',
    position: 'relative',
  },
  selectedBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: (260 - ITEM_H) / 2,
    height: ITEM_H,
    backgroundColor: '#FFF6DC',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.yellow,
    zIndex: 1,
  },
  row: {
    height: ITEM_H,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 26,
  },
  tickBar: {
    borderRadius: 2,
  },
  tickLabel: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
  },
  readout: {
    position: 'absolute',
    right: 16,
    top: 96,
    alignItems: 'flex-end',
    zIndex: 3,
  },
  cmText: {
    fontFamily: 'Nunito_900Black',
    fontSize: 30,
    letterSpacing: -0.6,
    color: colors.green,
  },
  ftText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    color: colors.ink,
    marginTop: 2,
  },
  nudgeUp: {
    position: 'absolute',
    right: 16,
    top: 14,
    zIndex: 3,
  },
  nudgeDown: {
    position: 'absolute',
    right: 16,
    bottom: 14,
    zIndex: 3,
  },
  nudgeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default HeightWheel;
