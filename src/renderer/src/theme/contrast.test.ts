import { describe, expect, it } from 'vitest'
import { compositeColor, contrastRatio, meetsAA, parseColor, relativeLuminance } from './contrast'
import { DARK_PALETTE, LIGHT_PALETTE, PALETTES, type AppPaletteTokens } from './tokens'

function expectContrast(label: string, foreground: string, background: string, min: number): void {
  const ratio = contrastRatio(foreground, background)
  expect(
    meetsAA(ratio, { min }),
    `${label}: ${foreground} on ${background} = ${ratio.toFixed(2)}:1 (minimum ${min}:1)`
  ).toBe(true)
}

function flattenedKeys(value: unknown, prefix = ''): string[] {
  if (value === null || typeof value !== 'object') return [prefix]
  const keys: string[] = []
  for (const [key, nested] of Object.entries(value)) {
    const next = prefix === '' ? key : `${prefix}.${key}`
    keys.push(...flattenedKeys(nested, next))
  }
  return keys.sort()
}

describe('contrast helper', () => {
  it('parses hex and rgb/rgba colors and rejects invalid input', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 })
    expect(parseColor('#1e293b')).toEqual({ r: 30, g: 41, b: 59, a: 1 })
    expect(parseColor('rgba(15, 23, 42, 0.5)')).toEqual({ r: 15, g: 23, b: 42, a: 0.5 })
    expect(parseColor('not-a-color')).toBeNull()
  })

  it('computes WCAG relative luminance and contrast extremes', () => {
    expect(relativeLuminance('#000000')).toBe(0)
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5)
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
  })

  it('matches known WCAG reference pairs', () => {
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2)
    expect(contrastRatio('#949494', '#ffffff')).toBeGreaterThanOrEqual(3)
    expect(meetsAA(4.5)).toBe(true)
    expect(meetsAA(4.49)).toBe(false)
    expect(meetsAA(3, { min: 3 })).toBe(true)
  })

  it('composites translucent colors over a backdrop', () => {
    expect(compositeColor('rgba(255, 255, 255, 0.92)', '#000000')).toBe('#ebebeb')
    expect(() => compositeColor('nope', '#000000')).toThrow(RangeError)
  })
})

describe('app themes share the same custom token keys', () => {
  it('keeps light and dark custom palette structures identical', () => {
    expect(flattenedKeys(LIGHT_PALETTE.custom)).toEqual(flattenedKeys(DARK_PALETTE.custom))
    expect(LIGHT_PALETTE.mode).toBe('light')
    expect(DARK_PALETTE.mode).toBe('dark')
  })
})

describe.each(['light', 'dark'] as const)('palette contrast — %s theme', (mode) => {
  const palette: AppPaletteTokens = PALETTES[mode]

  it('body text tokens pass AA 4.5:1 on default and paper backgrounds', () => {
    for (const background of [palette.background.default, palette.background.paper]) {
      expectContrast(`${mode} text.primary`, palette.text.primary, background, 4.5)
      expectContrast(`${mode} text.secondary`, palette.text.secondary, background, 4.5)
    }
  })

  it('palette main colors with their contrastText pass AA 4.5:1', () => {
    for (const key of ['primary', 'secondary', 'error', 'warning', 'success', 'info'] as const) {
      expectContrast(`${mode} ${key}.main`, palette[key].contrastText, palette[key].main, 4.5)
    }
  })

  it('semantic text and surface pairs pass AA 4.5:1', () => {
    const surface = palette.custom.surface
    expectContrast(`${mode} warning text/bg`, surface.warning.text, surface.warning.bg, 4.5)
    expectContrast(
      `${mode} warning text/bgStrong`,
      surface.warning.text,
      surface.warning.bgStrong,
      4.5
    )
    expectContrast(
      `${mode} warning textOnPaper/paper`,
      surface.warning.textOnPaper,
      palette.background.paper,
      4.5
    )
    expectContrast(
      `${mode} warning textOnPaper/default`,
      surface.warning.textOnPaper,
      palette.background.default,
      4.5
    )
    expectContrast(`${mode} error text/bg`, surface.error.text, surface.error.bg, 4.5)
    expectContrast(`${mode} error text/bgStrong`, surface.error.text, surface.error.bgStrong, 4.5)
    expectContrast(
      `${mode} error textOnPaper/paper`,
      surface.error.textOnPaper,
      palette.background.paper,
      4.5
    )
    expectContrast(
      `${mode} error textOnPaper/default`,
      surface.error.textOnPaper,
      palette.background.default,
      4.5
    )
    expectContrast(`${mode} info text/bg`, surface.info.text, surface.info.bg, 4.5)
    expectContrast(`${mode} info text/paper`, surface.info.text, palette.background.paper, 4.5)
    expectContrast(`${mode} success text/bg`, surface.success.text, surface.success.bg, 4.5)
  })

  it('selection, links, and primary accents meet their thresholds', () => {
    expectContrast(
      `${mode} selection.text/action.selected`,
      palette.custom.selection.text,
      palette.action.selected,
      4.5
    )
    expectContrast(
      `${mode} primary.dark/paper`,
      palette.primary.dark,
      palette.background.paper,
      4.5
    )
    expectContrast(`${mode} primary.main/paper`, palette.primary.main, palette.background.paper, 3)
  })

  it('control borders and focus ring meet 3:1 for UI boundaries', () => {
    for (const background of [palette.background.default, palette.background.paper]) {
      expectContrast(`${mode} border.control`, palette.custom.border.control, background, 3)
      expectContrast(`${mode} focus ring`, palette.custom.focusRing, background, 3)
    }
  })

  it('map tokens are verified at documented thresholds', () => {
    const map = palette.custom.map

    // Documented thresholds:
    // - map.labelHalo vs map.canvas: knockout halo is deliberately near the canvas
    //   colour (documented ratio recorded, 1:1 minimum); actual label readability is
    //   guaranteed by label fill vs canvas (>= 4.5) and halo vs label fill (>= 3).
    expect(contrastRatio(map.labelHalo, map.canvas)).toBeGreaterThanOrEqual(1)
    expectContrast(`${mode} map.groupLabel/map.canvas`, map.groupLabel, map.canvas, 4.5)
    expectContrast(`${mode} map.labelHalo/map.groupLabel`, map.labelHalo, map.groupLabel, 3)
    expectContrast(
      `${mode} map.stackBadgeText/map.stackBadgeBg`,
      map.stackBadgeText,
      map.stackBadgeBg,
      4.5
    )
    expectContrast(
      `${mode} map.groupBadgeText/map.groupMarker`,
      map.groupBadgeText,
      map.groupMarker,
      4.5
    )
    expectContrast(
      `${mode} map.placeholderText/map.placeholderFill`,
      map.placeholderText,
      map.placeholderFill,
      4.5
    )
    // Attribution stays fixed white in both themes; worst case is the white
    // background alpha-composited over black.
    const attributionBg = compositeColor(map.attributionBackground, '#000000')
    expectContrast(
      `${mode} map.attributionText/map.attributionBackground`,
      map.attributionText,
      attributionBg,
      4.5
    )
    // Report document stays light in both themes.
    expectContrast(
      `${mode} report.text/report.paper`,
      palette.custom.report.text,
      palette.custom.report.paper,
      4.5
    )
  })
})

describe('map halo protection for user-chosen colors on dark map backgrounds', () => {
  it('map.entityHalo passes 3:1 against worst-case dark map backgrounds', () => {
    const darkBackgrounds = ['#000000', '#121212', '#1e1e1e']
    for (const palette of [LIGHT_PALETTE, DARK_PALETTE]) {
      for (const background of darkBackgrounds) {
        expectContrast(
          `map.entityHalo (${palette.mode}) on ${background}`,
          palette.custom.map.entityHalo,
          background,
          3
        )
      }
    }
  })
})
