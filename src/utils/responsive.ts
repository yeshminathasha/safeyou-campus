/**
 * Responsive sizing utility for SafeYou-Campus.
 *
 * Uses useWindowDimensions (re-renders on rotation) to give every screen
 * and component access to the live screen size. Values are derived from
 * a 390pt baseline (iPhone 14 / average Android flagship) so the app
 * looks identical on the design-reference device and scales cleanly on
 * everything from a 5" budget phone to a large-screen tablet.
 */

import { useWindowDimensions } from 'react-native';

/** Design-reference screen width (iPhone 14 logical pixels). */
const BASE_WIDTH = 390;

/** Design-reference screen height. */
const BASE_HEIGHT = 844;

/**
 * Returns a hook that exposes:
 *  - `sw`  / `sh`   — live screen width / height
 *  - `wp(n)`         — n% of screen width
 *  - `hp(n)`         — n% of screen height
 *  - `scale(n)`      — scale a fixed design value by width ratio
 *  - `isSmall`       — true on phones narrower than 360pt
 *  - `isTablet`      — true on screens wider than 600pt
 *  - `sosButtonSize` — responsive SOS button diameter (scales with width)
 */
export function useResponsive() {
  const { width: sw, height: sh } = useWindowDimensions();

  const wp = (percent: number) => (sw * percent) / 100;
  const hp = (percent: number) => (sh * percent) / 100;
  const scale = (size: number) => Math.round((sw / BASE_WIDTH) * size);

  const isSmall = sw < 360;
  const isTablet = sw >= 600;

  // SOS button: 208pt on 390pt base → scales between 160pt (tiny phone)
  // and 240pt (tablet), capped so it never overwhelms the screen.
  const sosButtonSize = Math.min(240, Math.max(160, Math.round((sw / BASE_WIDTH) * 208)));

  return { sw, sh, wp, hp, scale, isSmall, isTablet, sosButtonSize };
}

/**
 * Static helper — use only when you cannot use a hook (e.g. StyleSheet).
 * For hook-based usage prefer useResponsive().
 */
import { Dimensions } from 'react-native';
const { width: SCREEN_W } = Dimensions.get('window');
export const scale = (size: number) => Math.round((SCREEN_W / BASE_WIDTH) * size);
export const wp = (percent: number) => (SCREEN_W * percent) / 100;
