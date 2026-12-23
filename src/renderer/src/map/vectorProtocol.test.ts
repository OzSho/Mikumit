import { describe, expect, it } from 'vitest'
import { parseGlyphUrl } from './vectorProtocol'

describe('parseGlyphUrl', () => {
  it('parses raw and percent-encoded font stack spaces', () => {
    expect(parseGlyphUrl('mikumit-glyphs://Noto Sans Regular/0-255.pbf')).toEqual({
      fontstack: 'Noto Sans Regular',
      range: '0-255'
    })
    expect(parseGlyphUrl('mikumit-glyphs://Noto%20Sans%20Medium/1280-1535.pbf')).toEqual({
      fontstack: 'Noto Sans Medium',
      range: '1280-1535'
    })
    expect(parseGlyphUrl('mikumit-glyphs://Noto Sans Medium/8192-8447.pbf')).toEqual({
      fontstack: 'Noto Sans Medium',
      range: '8192-8447'
    })
  })

  it('rejects wrong protocols, extensions, stacks, and ranges', () => {
    expect(parseGlyphUrl('mikumit-tiles://pack/1/2/3')).toBeNull()
    expect(parseGlyphUrl('mikumit-glyphs://Noto Sans Regular/0-255')).toBeNull()
    expect(parseGlyphUrl('mikumit-glyphs://Noto Sans Regular/0-255.pbf/extra')).toBeNull()
    expect(parseGlyphUrl('mikumit-glyphs://Noto Sans Hebrew Regular/1280-1535.pbf')).toBeNull()
    expect(parseGlyphUrl('mikumit-glyphs://Noto Sans Regular/3072-3327.pbf')).toBeNull()
    expect(parseGlyphUrl('mikumit-glyphs://Noto Sans Regular/abc.pbf')).toBeNull()
    expect(parseGlyphUrl('mikumit-glyphs://..%2FNoto%20Sans%20Regular/0-255.pbf')).toBeNull()
    expect(parseGlyphUrl('mikumit-glyphs://%E0%A4%A/0-255.pbf')).toBeNull()
  })
})
