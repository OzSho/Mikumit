import { describe, expect, it } from 'vitest'
import {
  bboxExtendsOutsidePack,
  boundsFromDrag,
  formatCoordinate6,
  parseCoordinate6,
  roundedBounds
} from './bboxSelection'

const PACK = { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }

describe('bboxSelection', () => {
  it('normalizes drag endpoints in any direction', () => {
    expect(boundsFromDrag({ lon: 34.78, lat: 32.085 }, { lon: 34.79, lat: 32.09 })).toEqual({
      north: 32.09,
      south: 32.085,
      east: 34.79,
      west: 34.78
    })
    expect(boundsFromDrag({ lon: 34.79, lat: 32.09 }, { lon: 34.78, lat: 32.085 })).toEqual({
      north: 32.09,
      south: 32.085,
      east: 34.79,
      west: 34.78
    })
  })

  it('returns null for degenerate or invalid drags', () => {
    expect(boundsFromDrag({ lon: 34.78, lat: 32.08 }, { lon: 34.78, lat: 32.09 })).toBeNull()
    expect(boundsFromDrag({ lon: Number.NaN, lat: 32.08 }, { lon: 34.79, lat: 32.09 })).toBeNull()
  })

  it('detects bboxes that partially or fully extend outside pack bounds', () => {
    expect(bboxExtendsOutsidePack(PACK, PACK)).toBe(false)
    expect(
      bboxExtendsOutsidePack({ north: 32.091, south: 32.08, east: 34.79, west: 34.77 }, PACK)
    ).toBe(true)
    expect(
      bboxExtendsOutsidePack({ north: 32.09, south: 32.08, east: 34.8, west: 34.77 }, PACK)
    ).toBe(true)
    expect(bboxExtendsOutsidePack(PACK, null)).toBe(false)
  })

  it('formats and parses 6-decimal coordinates', () => {
    expect(formatCoordinate6(32.0853)).toBe('32.085300')
    expect(parseCoordinate6(' 32.085300 ')).toBe(32.0853)
    expect(parseCoordinate6('')).toBeNull()
    expect(parseCoordinate6('abc')).toBeNull()
    expect(roundedBounds({ north: 32.08530004, south: 32, east: 34.8, west: 34.7 })).toEqual({
      north: 32.0853,
      south: 32,
      east: 34.8,
      west: 34.7
    })
  })
})
