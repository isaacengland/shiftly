/**
 * Shiftly design tokens
 * Translated from Figma Make CSS export (theme.css / tailwind.css)
 * React Native does not support CSS variables or oklch — all values are resolved hex/numeric.
 *
 * Usage:
 *   import { colors, spacing, radius, typography } from '../theme';
 *   style={{ backgroundColor: colors.background, borderRadius: radius.md }}
 */

export const colors = {
  // ── Backgrounds ────────────────────────────────────────────────────────────
  background:       '#111111', // app background  (oklch 0.145 → ~#111)
  surface:          '#1a1a1a', // card / tab bar  (oklch 0.145 slightly lifted)
  surfaceRaised:    '#222222', // elevated cards, modals

  // ── Foregrounds ────────────────────────────────────────────────────────────
  foreground:       '#fafafa', // primary text    (oklch 0.985)
  mutedForeground:  '#9fa7b3', // secondary text  (oklch 0.708 neutral)

  // ── Brand ──────────────────────────────────────────────────────────────────
  primary:          '#639922', // green — Start Dash, active tabs, CTAs
  primaryForeground:'#ffffff',

  // ── Semantic ───────────────────────────────────────────────────────────────
  destructive:      '#a32d2d', // red  — End Dash, delete actions
  destructiveForeground: '#ffffff',

  // ── UI Chrome ──────────────────────────────────────────────────────────────
  border:           '#2e2e2e', // oklch 0.269 neutral → ~#2e2e2e
  input:            '#2e2e2e',
  inputBackground:  '#1e1e1e',
  ring:             '#555555', // focus ring (oklch 0.439)

  // ── Muted surfaces ─────────────────────────────────────────────────────────
  muted:            '#2e2e2e', // chips, tags, subtle fills

  // ── Charts / heatmap scale (green intensity, low → high) ───────────────────
  chart1:           '#1a3a05',
  chart2:           '#2d5c0e',
  chart3:           '#457a18',
  chart4:           '#639922',
  chart5:           '#85c23a',
} as const;

export const spacing = {
  xs:   4,
  sm:   8,
  md:   16,
  lg:   24,
  xl:   32,
  '2xl': 48,
  '3xl': 64,
} as const;

export const radius = {
  sm:   4,   // calc(0.625rem - 4px)
  md:   8,   // calc(0.625rem - 2px)
  lg:   10,  // 0.625rem base
  xl:   14,  // calc(0.625rem + 4px)
  full: 9999,
} as const;

export const typography = {
  size: {
    xs:   12,
    sm:   14,
    base: 16,  // --font-size: 16px
    lg:   18,
    xl:   20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
  weight: {
    normal:  '400' as const,  // --font-weight-normal
    medium:  '500' as const,  // --font-weight-medium
    semibold:'600' as const,
    bold:    '700' as const,
  },
  lineHeight: {
    tight:  1.25,
    base:   1.5,
    loose:  1.75,
  },
} as const;

/** Convenience re-export so imports stay terse */
export default { colors, spacing, radius, typography };
