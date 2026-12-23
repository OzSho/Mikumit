import { describe, expect, it } from 'vitest'
import {
  assertValidBounds,
  bboxSizeMeters,
  isValidBounds,
  lonLatToMeters,
  metersPerDegreeLat,
  metersPerDegreeLon,
  metersToLonLat,
  type VectorBounds
} from './geoFrame'

const TEL_AVIV: VectorBounds = {
  north: 32.09,
  south: 32.08,
  east: 34.79,
  west: 34.77
}

describe('geoFrame', () => {
  it('returns the fixed meters per degree latitude', () => {
    expect(metersPerDegreeLat()).toBe(111132)
  })

  it('computes cos-based meters per degree longitude at multiple latitudes', () => {
    expect(metersPerDegreeLon(0)).toBeCloseTo(111320, 6)
    expect(metersPerDegreeLon(32.0853)).toBeCloseTo(111320 * Math.cos((32.0853 * Math.PI) / 180), 6)
    expect(metersPerDegreeLon(60)).toBeCloseTo(111320 * 0.5, 6)
    expect(metersPerDegreeLon(-45)).toBeCloseTo(111320 * Math.SQRT1_2, 6)
  })

  it('maps the northwest corner to (0,0) and axes east/south', () => {
    const nw = lonLatToMeters(TEL_AVIV.west, TEL_AVIV.north, TEL_AVIV)
    expect(nw.x).toBeCloseTo(0, 10)
    expect(nw.y).toBeCloseTo(0, 10)

    const se = lonLatToMeters(TEL_AVIV.east, TEL_AVIV.south, TEL_AVIV)
    expect(se.x).toBeGreaterThan(0)
    expect(se.y).toBeGreaterThan(0)

    const east = lonLatToMeters(TEL_AVIV.east, TEL_AVIV.north, TEL_AVIV)
    expect(east.x).toBeGreaterThan(0)
    expect(east.y).toBeCloseTo(0, 10)
  })

  it('computes bbox size in meters for small and large bounds', () => {
    const small: VectorBounds = {
      north: 32.085,
      south: 32.08495,
      east: 34.78185,
      west: 34.7818
    }
    const smallSize = bboxSizeMeters(small)
    expect(smallSize.height).toBeCloseTo(0.00005 * 111132, 6)
    expect(smallSize.width).toBeCloseTo(0.00005 * 111320 * Math.cos((32.084975 * Math.PI) / 180), 6)

    const country: VectorBounds = { north: 33.3, south: 29.5, east: 35.9, west: 34.2 }
    const countrySize = bboxSizeMeters(country)
    expect(countrySize.height).toBeCloseTo(3.8 * 111132, 6)
    expect(countrySize.width).toBeGreaterThan(150000)
  })

  it('roundtrips lon/lat to meters and back within 1e-6 degrees', () => {
    const points = [
      { lon: 34.7818, lat: 32.0853 },
      { lon: TEL_AVIV.west, lat: TEL_AVIV.north },
      { lon: TEL_AVIV.east, lat: TEL_AVIV.south },
      { lon: 34.775, lat: 32.088 }
    ]
    for (const point of points) {
      const meters = lonLatToMeters(point.lon, point.lat, TEL_AVIV)
      const back = metersToLonLat(meters, TEL_AVIV)
      expect(Math.abs(back.lon - point.lon)).toBeLessThan(1e-6)
      expect(Math.abs(back.lat - point.lat)).toBeLessThan(1e-6)
    }
  })

  it('roundtrips at high latitude bounds', () => {
    const bounds: VectorBounds = { north: 60.01, south: 60, east: 25.01, west: 25 }
    const point = { x: 123.4, y: 456.7 }
    const lonLat = metersToLonLat(point, bounds)
    const backMeters = lonLatToMeters(lonLat.lon, lonLat.lat, bounds)
    expect(backMeters.x).toBeCloseTo(point.x, 6)
    expect(backMeters.y).toBeCloseTo(point.y, 6)
  })

  it('validates bounds', () => {
    expect(isValidBounds(TEL_AVIV)).toBe(true)
    expect(isValidBounds({ ...TEL_AVIV, north: TEL_AVIV.south })).toBe(false)
    expect(isValidBounds({ ...TEL_AVIV, east: TEL_AVIV.west })).toBe(false)
    expect(isValidBounds({ ...TEL_AVIV, north: 95 })).toBe(false)
    expect(isValidBounds({ ...TEL_AVIV, east: Number.NaN })).toBe(false)
    expect(() => assertValidBounds({ ...TEL_AVIV, north: 0, south: 1 })).toThrow(
      /vector\.invalidBounds/
    )
    expect(() => lonLatToMeters(Number.NaN, 32, TEL_AVIV)).toThrow(/vector\.invalidCoordinate/)
  })
})
