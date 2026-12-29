import { describe, expect, it } from 'vitest'
import { darkTheme, lightTheme, theme } from '../theme'
import { buildThemeCssVars } from './applyCssVars'
import { DARK_PALETTE, LIGHT_PALETTE } from './tokens'

describe('app themes', () => {
  it('uses RTL direction and Heebo at the theme level in both themes', () => {
    for (const candidate of [lightTheme, darkTheme]) {
      expect(candidate.direction).toBe('rtl')
      expect(candidate.typography.fontFamily).toContain('Heebo')
    }
    expect(theme).toBe(lightTheme)
  })

  it('exposes the custom palette tokens on the MUI theme', () => {
    expect(lightTheme.palette.custom).toEqual(LIGHT_PALETTE.custom)
    expect(darkTheme.palette.custom).toEqual(DARK_PALETTE.custom)
    expect(lightTheme.palette.mode).toBe('light')
    expect(darkTheme.palette.mode).toBe('dark')
  })

  it('builds CSS variables for colors, spacing, radius, typography, and shadows', () => {
    const lightVars = buildThemeCssVars(lightTheme)
    const darkVars = buildThemeCssVars(darkTheme)

    expect(lightVars['--mk-color-bg-paper']).toBe('#ffffff')
    expect(darkVars['--mk-color-bg-paper']).toBe('#1e1e1e')
    expect(lightVars['--mk-color-warning-main']).toBe('#8a4b00')
    expect(lightVars['--mk-color-map-canvas']).toBe('#f8fafc')
    expect(darkVars['--mk-color-map-canvas']).toBe('#121212')
    expect(lightVars['--mk-color-border-control']).toBe('#64748b')

    expect(lightVars['--mk-space-1']).toBe('8px')
    expect(lightVars['--mk-space-0-5']).toBe('4px')
    expect(lightVars['--mk-radius-sm']).toBe('4px')
    expect(lightVars['--mk-radius-md']).toBe('8px')
    expect(lightVars['--mk-font-sm']).toBe('0.875rem')
    expect(lightVars['--mk-shadow-dialog']).toBe(lightTheme.shadows[16])

    expect(Object.keys(lightVars)).toEqual(Object.keys(darkVars))
  })
})
