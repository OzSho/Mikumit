export const GLYPH_PROTOCOL = 'mikumit-glyphs'

export const GLYPH_URL_TEMPLATE = 'mikumit-glyphs://{fontstack}/{range}.pbf'

export const GLYPH_FONT_STACKS = ['Noto Sans Regular', 'Noto Sans Medium'] as const

export type GlyphFontStack = (typeof GLYPH_FONT_STACKS)[number]

export const GLYPH_RANGES = [
  '0-255',
  '256-511',
  '512-767',
  '768-1023',
  '1024-1279',
  '1280-1535',
  '1536-1791',
  '8192-8447',
  '65024-65279'
] as const

export type GlyphRange = (typeof GLYPH_RANGES)[number]

export const GLYPH_RANGE_PATTERN = /^\d+-\d+$/

export function isGlyphFontStack(value: unknown): value is GlyphFontStack {
  return typeof value === 'string' && (GLYPH_FONT_STACKS as readonly string[]).includes(value)
}

export function isGlyphRange(value: unknown): value is GlyphRange {
  return (
    typeof value === 'string' &&
    GLYPH_RANGE_PATTERN.test(value) &&
    (GLYPH_RANGES as readonly string[]).includes(value)
  )
}
