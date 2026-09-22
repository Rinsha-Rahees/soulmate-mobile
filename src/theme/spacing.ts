// Design System - Spacing & Radius
// Base 4px unit; radii match the pill/card/button radii used throughout
// SoulMate.dc.html.

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  none: 0,
  xs: 4,
  sm: 8,
  input: 14,
  card: 20,
  large: 26,
  pill: 999,
};

// Legacy alias — earlier components import `spacingCombos.borderRadius.*`.
export const spacingCombos = {
  padding: spacing,
  margin: spacing,
  gap: spacing,
  borderRadius: {
    none: radius.none,
    xs: radius.xs,
    sm: radius.sm,
    md: radius.input,
    lg: radius.card,
    xl: radius.large,
    full: radius.pill,
  },
};

export type Spacing = keyof typeof spacing;
export type BorderRadius = keyof typeof spacingCombos.borderRadius;

export default spacing;
