// RangeSlider — one track with two draggable thumbs (min and max), used for
// the Discover filters' Age and Height ranges. Pure JS (PanResponder), so it
// needs no native module and no rebuild beyond the normal one.
import React, { useMemo, useRef, useState } from 'react';
import { View, PanResponder, StyleSheet, LayoutChangeEvent } from 'react-native';
import { colors } from '@/theme';

interface RangeSliderProps {
  min: number;
  max: number;
  step?: number;
  low: number;
  high: number;
  /** Smallest allowed distance between the two thumbs. */
  minGap?: number;
  onChange: (low: number, high: number) => void;
}

const THUMB = 28;
const TRACK_H = 5;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const RangeSlider: React.FC<RangeSliderProps> = ({ min, max, step = 1, low, high, minGap = 1, onChange }) => {
  const [width, setWidth] = useState(0);
  const usable = Math.max(1, width - THUMB);

  // Responders are created once, so they read the latest props through a ref.
  const latest = useRef({ min, max, step, minGap, low, high, onChange, usable });
  latest.current = { min, max, step, minGap, low, high, onChange, usable };
  const startValue = useRef(0);

  const makeResponder = (which: 'low' | 'high') =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // Don't let the surrounding sheet's ScrollView take the gesture mid-drag.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        startValue.current = which === 'low' ? latest.current.low : latest.current.high;
      },
      onPanResponderMove: (_, g) => {
        const c = latest.current;
        const raw = startValue.current + (g.dx / c.usable) * (c.max - c.min);
        const snapped = clamp(Math.round(raw / c.step) * c.step, c.min, c.max);
        if (which === 'low') c.onChange(Math.min(snapped, c.high - c.minGap), c.high);
        else c.onChange(c.low, Math.max(snapped, c.low + c.minGap));
      },
    });

  const lowResponder = useMemo(() => makeResponder('low'), []);
  const highResponder = useMemo(() => makeResponder('high'), []);

  const toX = (v: number) => ((clamp(v, min, max) - min) / (max - min)) * usable;
  const lowX = toX(low);
  const highX = toX(high);

  return (
    <View style={styles.wrap} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      <View style={styles.track} />
      <View style={[styles.fill, { left: lowX + THUMB / 2, width: Math.max(0, highX - lowX) }]} />
      <View
        style={[styles.thumb, { left: lowX, zIndex: low > (min + max) / 2 ? 3 : 2 }]}
        {...lowResponder.panHandlers}
      />
      <View style={[styles.thumb, { left: highX, zIndex: 2 }]} {...highResponder.panHandlers} />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { height: 44, justifyContent: 'center' },
  track: {
    position: 'absolute', left: THUMB / 2, right: THUMB / 2, top: (44 - TRACK_H) / 2,
    height: TRACK_H, borderRadius: TRACK_H / 2, backgroundColor: colors.line,
  },
  fill: {
    position: 'absolute', top: (44 - TRACK_H) / 2, height: TRACK_H, borderRadius: TRACK_H / 2, backgroundColor: colors.green,
  },
  thumb: {
    position: 'absolute', top: (44 - THUMB) / 2, width: THUMB, height: THUMB, borderRadius: THUMB / 2,
    backgroundColor: colors.white, borderWidth: 2.5, borderColor: colors.green,
  },
});

export default RangeSlider;
