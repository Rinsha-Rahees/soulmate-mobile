// Design System - Colors
// Extracted exactly from SoulMate.dc.html (the approved interactive prototype).
// These are the source of truth — do not substitute or "improve" them.

export const colors = {
  ink: '#16150F', // primary text / borders on light surfaces
  paper: '#FBF8F0', // app background
  green: '#1E5B45', // primary brand accent (belief badge, CTAs, links)
  deepGreen: '#16442F', // hover/active state of green
  yellow: '#FFC833', // primary CTA / highlight
  yellowHover: '#FFD75E',
  sage: '#E9EEE4', // soft green surface (safety notices, system chat bubble)
  sageBorder: '#D5DECD',
  line: '#E3DED1', // default border
  lineLight: '#F0ECE1', // hairline dividers
  muted: '#6E6A5C', // secondary text
  mutedLight: '#A6A294', // tertiary text / placeholders
  error: '#C2402B',
  white: '#FFFFFF',
  overlay: 'rgba(16,15,9,.5)',
  cardShadow: 'rgba(22,21,15,.18)',
} as const;

export type Theme = typeof colors;
export type ThemeName = 'light';

// Both themes point at the same palette — SoulMate.dc.html defines a single
// light theme only. Kept as a pair so any existing `theme.colors` / `lightTheme`
// import site keeps compiling without a dark-mode redesign.
export const lightTheme = colors;
export const darkTheme = colors;

export default colors;
