/**
 * Single source of truth for app palette tokens and scales.
 *
 * Custom tokens live under `palette.custom` with identical keys in both
 * themes so components and CSS variables work the same in light and dark.
 * Contrast thresholds verified by `contrast.test.ts`:
 * - body text tokens: WCAG AA 4.5:1
 * - large text / icons / UI boundaries (control border, focus ring): 3:1
 * - map halo/knockout tokens and fixed-overlay tokens: documented per pair
 */

export type AppThemeMode = 'light' | 'dark'

export interface AppMapTokens {
  canvas: string
  imageFrame: string
  imageBorder: string
  placeholderFill: string
  placeholderStroke: string
  placeholderText: string
  selection: string
  selectionStrong: string
  selectionFill: string
  highlight: string
  highlightStroke: string
  highlightText: string
  measure: string
  zoneDefault: string
  zoneSelected: string
  radiusStroke: string
  entityHalo: string
  labelHalo: string
  groupMarker: string
  groupSelected: string
  groupLabel: string
  groupBadgeText: string
  stackBadgeBg: string
  stackBadgeText: string
  shelterFallbackStroke: string
  scrim: string
  overlayScrim: string
  childVectorFill: string
  childVectorStroke: string
  childVectorText: string
  childUncalibratedFill: string
  childUncalibratedStroke: string
  childUncalibratedText: string
  childImageScrim: string
  kindPlace: string
  kindArea: string
  kindBuilding: string
  kindCustom: string
  attributionBackground: string
  attributionText: string
}

export interface AppSurfaceToken {
  bg: string
  bgStrong?: string
  text: string
  textOnPaper?: string
  border: string
}

export interface AppPaletteCustom {
  border: { control: string; subtle: string }
  focusRing: string
  selection: { text: string }
  surface: {
    warning: Required<AppSurfaceToken>
    error: Required<AppSurfaceToken>
    info: AppSurfaceToken
    success: AppSurfaceToken
  }
  swatch: { border: string }
  overlay: { devBg: string; devText: string }
  map: AppMapTokens
  report: { paper: string; text: string }
}

export interface AppPaletteTokens {
  mode: AppThemeMode
  primary: { main: string; light: string; dark: string; contrastText: string }
  secondary: { main: string; light: string; dark: string; contrastText: string }
  error: { main: string; light: string; dark: string; contrastText: string }
  warning: { main: string; light: string; dark: string; contrastText: string }
  success: { main: string; light: string; dark: string; contrastText: string }
  info: { main: string; light: string; dark: string; contrastText: string }
  background: { default: string; paper: string }
  text: { primary: string; secondary: string; disabled: string }
  divider: string
  action: { hover: string; selected: string }
  custom: AppPaletteCustom
}

const ATTRIBUTION_TOKENS = {
  attributionBackground: 'rgba(255, 255, 255, 0.92)',
  attributionText: '#1e293b'
}

const REPORT_TOKENS = {
  paper: '#ffffff',
  text: '#0f172a'
}

const OVERLAY_DEV_TOKENS = {
  devBg: 'rgba(15, 23, 42, 0.75)',
  devText: '#f8fafc'
}

export const LIGHT_PALETTE: AppPaletteTokens = {
  mode: 'light',
  primary: { main: '#2563eb', light: '#60a5fa', dark: '#1d4ed8', contrastText: '#ffffff' },
  secondary: { main: '#6a1b9a', light: '#9c4dcc', dark: '#4a148c', contrastText: '#ffffff' },
  error: { main: '#d32f2f', light: '#ef5350', dark: '#b71c1c', contrastText: '#ffffff' },
  warning: { main: '#8a4b00', light: '#b26a00', dark: '#5c3300', contrastText: '#ffffff' },
  success: { main: '#2e7d32', light: '#4caf50', dark: '#1b5e20', contrastText: '#ffffff' },
  info: { main: '#01579b', light: '#0277bd', dark: '#003c6c', contrastText: '#ffffff' },
  background: { default: '#f8fafc', paper: '#ffffff' },
  text: { primary: '#0f172a', secondary: '#475569', disabled: '#94a3b8' },
  divider: '#e2e8f0',
  action: { hover: '#f1f5f9', selected: '#dbeafe' },
  custom: {
    border: { control: '#64748b', subtle: '#e2e8f0' },
    focusRing: '#2563eb',
    selection: { text: '#1e3a8a' },
    surface: {
      warning: {
        bg: '#fffbeb',
        bgStrong: '#fef3c7',
        text: '#92400e',
        textOnPaper: '#b45309',
        border: '#b45309'
      },
      error: {
        bg: '#fef2f2',
        bgStrong: '#fee2e2',
        text: '#b91c1c',
        textOnPaper: '#b91c1c',
        border: '#b91c1c'
      },
      info: { bg: '#eff6ff', text: '#1e3a8a', border: '#1d4ed8' },
      success: { bg: '#edf7ed', text: '#1b5e20', border: '#2e7d32' }
    },
    swatch: { border: 'rgba(15, 23, 42, 0.25)' },
    overlay: OVERLAY_DEV_TOKENS,
    map: {
      canvas: '#f8fafc',
      imageFrame: '#ffffff',
      imageBorder: '#cbd5e1',
      placeholderFill: '#e2e8f0',
      placeholderStroke: '#94a3b8',
      placeholderText: '#475569',
      selection: '#2563eb',
      selectionStrong: '#1d4ed8',
      selectionFill: 'rgba(37, 99, 235, 0.15)',
      highlight: '#f59e0b',
      highlightStroke: '#d97706',
      highlightText: '#92400e',
      measure: '#0f766e',
      zoneDefault: '#2563eb',
      zoneSelected: '#1d4ed8',
      radiusStroke: '#64748b',
      entityHalo: '#ffffff',
      labelHalo: '#ffffff',
      groupMarker: '#7c3aed',
      groupSelected: '#2563eb',
      groupLabel: '#4c1d95',
      groupBadgeText: '#ffffff',
      stackBadgeBg: '#1e293b',
      stackBadgeText: '#ffffff',
      shelterFallbackStroke: '#1f2937',
      scrim: 'rgba(15, 23, 42, 0.35)',
      overlayScrim: 'rgba(248, 250, 252, 0.75)',
      childVectorFill: 'rgba(37, 99, 235, 0.12)',
      childVectorStroke: '#2563eb',
      childVectorText: '#1d4ed8',
      childUncalibratedFill: 'rgba(245, 158, 11, 0.15)',
      childUncalibratedStroke: '#d97706',
      childUncalibratedText: '#92400e',
      childImageScrim: 'rgba(255, 255, 255, 0.65)',
      kindPlace: '#2e7d32',
      kindArea: '#1565c0',
      kindBuilding: '#6a1b9a',
      kindCustom: '#ef6c00',
      ...ATTRIBUTION_TOKENS
    },
    report: REPORT_TOKENS
  }
}

export const DARK_PALETTE: AppPaletteTokens = {
  mode: 'dark',
  primary: { main: '#90caf9', light: '#c3fdff', dark: '#64b5f6', contrastText: '#0f172a' },
  secondary: { main: '#ce93d8', light: '#f3e5f5', dark: '#ab47bc', contrastText: '#1a001f' },
  error: { main: '#c62828', light: '#ef5350', dark: '#8e0000', contrastText: '#ffffff' },
  warning: { main: '#8a4b00', light: '#b26a00', dark: '#5c3300', contrastText: '#ffffff' },
  success: { main: '#2e7d32', light: '#4caf50', dark: '#1b5e20', contrastText: '#ffffff' },
  info: { main: '#01579b', light: '#0277bd', dark: '#003c6c', contrastText: '#ffffff' },
  background: { default: '#121212', paper: '#1e1e1e' },
  text: { primary: '#f5f5f5', secondary: '#b0b0b0', disabled: '#8a8a8a' },
  divider: '#2c2c2c',
  action: { hover: '#2a2a2a', selected: '#1e3a5f' },
  custom: {
    border: { control: '#94a3b8', subtle: '#2c2c2c' },
    focusRing: '#90caf9',
    selection: { text: '#e3f2fd' },
    surface: {
      warning: {
        bg: '#332405',
        bgStrong: '#46320a',
        text: '#ffd59a',
        textOnPaper: '#ffb74d',
        border: '#fbbf24'
      },
      error: {
        bg: '#2c0b0b',
        bgStrong: '#451111',
        text: '#fca5a5',
        textOnPaper: '#fca5a5',
        border: '#ef5350'
      },
      info: { bg: '#0b2234', text: '#90caf9', border: '#64b5f6' },
      success: { bg: '#0d2312', text: '#a5d6a7', border: '#66bb6a' }
    },
    swatch: { border: 'rgba(255, 255, 255, 0.35)' },
    overlay: OVERLAY_DEV_TOKENS,
    map: {
      canvas: '#121212',
      imageFrame: '#ffffff',
      imageBorder: '#4b5563',
      placeholderFill: '#2a2a2a',
      placeholderStroke: '#4b5563',
      placeholderText: '#e5e7eb',
      selection: '#90caf9',
      selectionStrong: '#64b5f6',
      selectionFill: 'rgba(144, 202, 249, 0.2)',
      highlight: '#fbbf24',
      highlightStroke: '#fbbf24',
      highlightText: '#fde68a',
      measure: '#5eead4',
      zoneDefault: '#90caf9',
      zoneSelected: '#64b5f6',
      radiusStroke: '#94a3b8',
      entityHalo: '#ffffff',
      labelHalo: '#121212',
      groupMarker: '#c4b5fd',
      groupSelected: '#90caf9',
      groupLabel: '#ede9fe',
      groupBadgeText: '#1e1b4b',
      stackBadgeBg: '#e2e8f0',
      stackBadgeText: '#0f172a',
      shelterFallbackStroke: '#e5e7eb',
      scrim: 'rgba(0, 0, 0, 0.6)',
      overlayScrim: 'rgba(18, 18, 18, 0.75)',
      childVectorFill: 'rgba(144, 202, 249, 0.16)',
      childVectorStroke: '#90caf9',
      childVectorText: '#90caf9',
      childUncalibratedFill: 'rgba(251, 191, 36, 0.18)',
      childUncalibratedStroke: '#fbbf24',
      childUncalibratedText: '#fde68a',
      childImageScrim: 'rgba(0, 0, 0, 0.35)',
      kindPlace: '#66bb6a',
      kindArea: '#64b5f6',
      kindBuilding: '#ce93d8',
      kindCustom: '#ffb74d',
      ...ATTRIBUTION_TOKENS
    },
    report: REPORT_TOKENS
  }
}

export const PALETTES: Record<AppThemeMode, AppPaletteTokens> = {
  light: LIGHT_PALETTE,
  dark: DARK_PALETTE
}

/** Spacing steps expressed in 8px theme-spacing units (0.5 = 4px, 1 = 8px). */
export const SPACING_STEPS = [
  0, 0.125, 0.25, 0.5, 0.625, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.5, 3.75, 4
] as const

/** Single consolidated app typography scale (CSS-variable tokens). */
export const TYPOGRAPHY_SCALE = {
  xs: '0.75rem',
  sm: '0.875rem',
  md: '0.95rem',
  lg: '1.1rem'
} as const

export type ShadowTokenName = '1' | '2' | 'dialog' | 'popover'
export const SHADOW_TOKEN_INDEX: Record<ShadowTokenName, number> = {
  '1': 1,
  '2': 2,
  dialog: 16,
  popover: 8
}
