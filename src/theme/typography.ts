// Design System - Typography
// Font: Nunito (matches the Google Fonts import in SoulMate.dc.html).
// Load these weights via expo-font / @expo-google-fonts/nunito in App.tsx:
//   Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold,
//   Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black

import { colors } from './colors';

export const fontFamily = {
  regular: 'Nunito_400Regular',
  medium: 'Nunito_500Medium',
  semiBold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extraBold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
};

export const typography = {
  fontFamily,

  sizes: {
    h1: { fontFamily: fontFamily.black, fontSize: 29, letterSpacing: -0.6, lineHeight: 32, color: colors.ink },
    h2: { fontFamily: fontFamily.black, fontSize: 26, letterSpacing: -0.5, lineHeight: 29, color: colors.ink },
    h3: { fontFamily: fontFamily.extraBold, fontSize: 21, letterSpacing: -0.3, lineHeight: 25, color: colors.ink },
    h4: { fontFamily: fontFamily.extraBold, fontSize: 17, letterSpacing: -0.1, lineHeight: 21, color: colors.ink },
    eyebrow: { fontFamily: fontFamily.extraBold, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase' as const, color: colors.green },
    body: { fontFamily: fontFamily.semiBold, fontSize: 15, lineHeight: 22, color: colors.ink },
    bodyMedium: { fontFamily: fontFamily.medium, fontSize: 14, lineHeight: 21, color: colors.muted },
    small: { fontFamily: fontFamily.semiBold, fontSize: 13, lineHeight: 18, color: colors.muted },
    tiny: { fontFamily: fontFamily.semiBold, fontSize: 11.5, lineHeight: 15, color: colors.mutedLight },
    label: { fontFamily: fontFamily.extraBold, fontSize: 12, lineHeight: 15, color: colors.ink },
    button: { fontFamily: fontFamily.black, fontSize: 15.5, lineHeight: 19, color: colors.ink },
    chip: { fontFamily: fontFamily.extraBold, fontSize: 13.5, lineHeight: 16 },
  },

  // Legacy weight map kept only so any leftover `fontWeight.bold`-style
  // reference does not crash while screens are migrated.
  fontWeight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
};

export type TypographyStyle = keyof typeof typography.sizes;

export default typography;
