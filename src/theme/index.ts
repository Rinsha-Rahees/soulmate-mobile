// Design System Export
// Central point for all theme/design system values

export { colors, lightTheme, darkTheme, type Theme, type ThemeName } from './colors';
export { typography, fontFamily, type TypographyStyle } from './typography';
export { spacing, radius, spacingCombos, type Spacing, type BorderRadius } from './spacing';

import { colors } from './colors';
import { typography } from './typography';
import { spacing, radius } from './spacing';

export const theme = {
  colors,
  typography,
  spacing,
  radius,
};

export default theme;
