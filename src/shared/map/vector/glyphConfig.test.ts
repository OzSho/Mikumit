import { describe, expect, it } from 'vitest'
import {
  GLYPH_FONT_STACKS,
  GLYPH_PROTOCOL,
  GLYPH_RANGES,
  GLYPH_RANGE_PATTERN,
  GLYPH_URL_TEMPLATE,
  isGlyphFontStack,
  isGlyphRange
} from './glyphConfig'

describe('glyphConfig', () => {
  it('defines the protocol, URL template, font stacks, and bundled ranges', () => {
    expect(GLYPH_PROTOCOL).toBe('mikumit-glyphs')
    expect(GLYPH_URL_TEMPLATE).toBe('mikumit-glyphs://{fontstack}/{range}.pbf')
    expect([...GLYPH_FONT_STACKS]).toEqual(['Noto Sans Regular', 'Noto Sans Medium'])
    expect([...GLYPH_RANGES]).toEqual([
      '0-255',
      '256-511',
      '512-767',
      '768-1023',
      '1024-1279',
      '1280-1535',
      '1536-1791',
      '8192-8447',
      '65024-65279'
    ])
    expect(GLYPH_RANGE_PATTERN.test('0-255')).toBe(true)
    expect(GLYPH_RANGE_PATTERN.test('8192-8447')).toBe(true)
    expect(GLYPH_RANGE_PATTERN.test('../x')).toBe(false)
    expect(GLYPH_RANGE_PATTERN.test('0-255.pbf')).toBe(false)
  })

  it('accepts only allowlisted font stacks', () => {
    expect(isGlyphFontStack('Noto Sans Regular')).toBe(true)
    expect(isGlyphFontStack('Noto Sans Medium')).toBe(true)
    expect(isGlyphFontStack('Noto Sans Hebrew Regular')).toBe(false)
    expect(isGlyphFontStack('Noto Sans Regular,Noto Sans Medium')).toBe(false)
    expect(isGlyphFontStack('../Noto Sans Regular')).toBe(false)
    expect(isGlyphFontStack(42)).toBe(false)
    expect(isGlyphFontStack(null)).toBe(false)
  })

  it('accepts only bundled ranges with the correct format', () => {
    expect(isGlyphRange('1280-1535')).toBe(true)
    expect(isGlyphRange('8192-8447')).toBe(true)
    expect(isGlyphRange('65024-65279')).toBe(true)
    expect(isGlyphRange('3072-3327')).toBe(false)
    expect(isGlyphRange('1280-1536')).toBe(false)
    expect(isGlyphRange('abc')).toBe(false)
    expect(isGlyphRange('1280-1535.pbf')).toBe(false)
    expect(isGlyphRange(10)).toBe(false)
  })
})
