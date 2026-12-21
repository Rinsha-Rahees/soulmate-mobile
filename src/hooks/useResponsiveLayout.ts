import { Platform, useWindowDimensions } from 'react-native';

export const DESKTOP_NAV_WIDTH = 228;

/** Browser layout adapts to viewport changes; native screens retain their layout. */
export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isDesktop = isWeb && width >= 900;
  const isWide = isDesktop && width >= 1180;
  const isTablet = isWeb && width >= 600 && !isDesktop;
  const contentWidth = width - (isDesktop ? DESKTOP_NAV_WIDTH : 0);
  return { width, height, isDesktop, isWide, isTablet, contentWidth };
}
