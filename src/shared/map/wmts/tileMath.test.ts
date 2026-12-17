import { describe, expect, it } from 'vitest'
import {
  MAX_ZOOM,
  MIN_ZOOM,
  WMTS_MATRIX_SET,
  displayUrl,
  gridDimensions,
  lonLatToTile,
  panCenter,
  tileLatLonBounds,
  tileSizeDegrees,
  tileUrl,
  type WmtsTileSource
} from './tileMath'

const TEL_AVIV = { lat: 32.0853, lon: 34.7818 }
const SOURCE: WmtsTileSource = {
  serverUrl: 'https://myserver/api/raster/v1/wmts',
  layer: 'my-layer',
  token: 'secret-token'
}

describe('CRS84 grid dimensions', () => {
  it('uses size = 360 / 2^(z+1) and cols/rows = 2^(z+1) x 2^z', () => {
    expect(tileSizeDegrees(0)).toBe(180)
    expect(gridDimensions(0)).toEqual({ cols: 2, rows: 1 })
    expect(tileSizeDegrees(9)).toBe(0.3515625)
    expect(gridDimensions(9)).toEqual({ cols: 1024, rows: 512 })
    expect(tileSizeDegrees(MAX_ZOOM)).toBe(360 / 2 ** (MAX_ZOOM + 1))
    expect(gridDimensions(MAX_ZOOM)).toEqual({ cols: 2 ** 23, rows: 2 ** 22 })
  })

  it('rejects out-of-range or non-integer zoom levels', () => {
    expect(() => tileSizeDegrees(MIN_ZOOM - 1)).toThrow(/wmts\.invalidZoom/)
    expect(() => tileSizeDegrees(MAX_ZOOM + 1)).toThrow(/wmts\.invalidZoom/)
    expect(() => tileSizeDegrees(1.5)).toThrow(/wmts\.invalidZoom/)
    expect(() => tileSizeDegrees(Number.NaN)).toThrow(/wmts\.invalidZoom/)
    expect(() => gridDimensions(23)).toThrow(/wmts\.invalidZoom/)
    expect(() => lonLatToTile(TEL_AVIV.lat, TEL_AVIV.lon, -1)).toThrow(/wmts\.invalidZoom/)
  })
})

describe('lonLatToTile', () => {
  it('maps Tel Aviv to x=610, y=164 at z=9', () => {
    expect(lonLatToTile(TEL_AVIV.lat, TEL_AVIV.lon, 9)).toEqual({ x: 610, y: 164 })
  })

  it('matches the doc-tested tile 9/614/161 bounds', () => {
    const bounds = tileLatLonBounds(9, 614, 161)
    expect(bounds.w).toBeCloseTo(35.859375, 10)
    expect(bounds.e).toBeCloseTo(36.2109375, 10)
    expect(bounds.n).toBeCloseTo(33.3984375, 10)
    expect(bounds.s).toBeCloseTo(33.046875, 10)
    const { x, y } = lonLatToTile(33.2, 36.0, 9)
    expect({ x, y }).toEqual({ x: 614, y: 161 })
  })

  it('puts the point inside its own tile bounds', () => {
    const { x, y } = lonLatToTile(TEL_AVIV.lat, TEL_AVIV.lon, 9)
    const bounds = tileLatLonBounds(9, x, y)
    expect(TEL_AVIV.lon).toBeGreaterThanOrEqual(bounds.w)
    expect(TEL_AVIV.lon).toBeLessThan(bounds.e)
    expect(TEL_AVIV.lat).toBeLessThanOrEqual(bounds.n)
    expect(TEL_AVIV.lat).toBeGreaterThan(bounds.s)
  })

  it('handles z=0 2x1 grid boundaries', () => {
    expect(gridDimensions(0)).toEqual({ cols: 2, rows: 1 })
    expect(lonLatToTile(0, -180, 0)).toEqual({ x: 0, y: 0 })
    expect(lonLatToTile(0, 0, 0)).toEqual({ x: 1, y: 0 })
    expect(lonLatToTile(0, 179.999, 0)).toEqual({ x: 1, y: 0 })
    expect(lonLatToTile(90, 10, 0)).toEqual({ x: 1, y: 0 })
    expect(lonLatToTile(-90, 10, 0)).toEqual({ x: 1, y: 0 })
  })

  it('wraps longitude and clamps polar latitude', () => {
    expect(lonLatToTile(0, 180, 9)).toEqual(lonLatToTile(0, -180, 9))
    expect(lonLatToTile(0, 540, 9)).toEqual(lonLatToTile(0, -180, 9))
    expect(lonLatToTile(0, -181, 9)).toEqual(lonLatToTile(0, 179, 9))
    expect(lonLatToTile(90, 0, 9)).toEqual({ x: 512, y: 0 })
    expect(lonLatToTile(-90, 0, 9)).toEqual({ x: 512, y: 511 })
    expect(lonLatToTile(91, 0, 9)).toEqual(lonLatToTile(90, 0, 9))
    expect(lonLatToTile(-91, 0, 9)).toEqual(lonLatToTile(-90, 0, 9))
  })

  it('handles the z=22 boundary', () => {
    const tile = lonLatToTile(0, 0, MAX_ZOOM)
    expect(tile).toEqual({ x: 2 ** 22, y: 2 ** 21 })
    const bounds = tileLatLonBounds(MAX_ZOOM, tile.x, tile.y)
    expect(bounds.w).toBeLessThanOrEqual(0)
    expect(bounds.e).toBeGreaterThan(0)
    expect(bounds.n).toBeGreaterThanOrEqual(0)
    expect(bounds.s).toBeLessThan(0)
    expect(lonLatToTile(0, -180, MAX_ZOOM)).toEqual({ x: 0, y: 2 ** 21 })
    expect(lonLatToTile(-90, 0, MAX_ZOOM)).toEqual({ x: 2 ** 22, y: 2 ** 22 - 1 })
  })
})

describe('tileLatLonBounds', () => {
  it('returns exact bounds for z=0 tiles', () => {
    expect(tileLatLonBounds(0, 0, 0)).toEqual({ n: 90, s: -90, e: 0, w: -180 })
    expect(tileLatLonBounds(0, 1, 0)).toEqual({ n: 90, s: -90, e: 180, w: 0 })
  })

  it('rejects out-of-range tile indices', () => {
    expect(() => tileLatLonBounds(0, 2, 0)).toThrow(/wmts\.invalidTile/)
    expect(() => tileLatLonBounds(0, 0, 1)).toThrow(/wmts\.invalidTile/)
    expect(() => tileLatLonBounds(9, -1, 0)).toThrow(/wmts\.invalidTile/)
    expect(() => tileLatLonBounds(9, 0, 1.5)).toThrow(/wmts\.invalidTile/)
  })
})

describe('panCenter', () => {
  it('steps by half the visible preview span at the current zoom', () => {
    const north = panCenter(TEL_AVIV.lat, TEL_AVIV.lon, 9, 'n')
    expect(north.lon).toBeCloseTo(TEL_AVIV.lon, 10)
    expect(north.lat - TEL_AVIV.lat).toBeCloseTo(((360 / 256) * 0.3515625) / 2, 10)

    const east = panCenter(TEL_AVIV.lat, TEL_AVIV.lon, 9, 'e')
    expect(east.lat).toBeCloseTo(TEL_AVIV.lat, 10)
    expect(east.lon - TEL_AVIV.lon).toBeCloseTo(((480 / 256) * 0.3515625) / 2, 10)

    expect(panCenter(TEL_AVIV.lat, TEL_AVIV.lon, 9, 's').lat).toBeLessThan(TEL_AVIV.lat)
    expect(panCenter(TEL_AVIV.lat, TEL_AVIV.lon, 9, 'w').lon).toBeLessThan(TEL_AVIV.lon)
  })

  it('clamps latitude and wraps longitude', () => {
    expect(panCenter(90, 0, 0, 'n').lat).toBe(90)
    expect(panCenter(-90, 0, 0, 's').lat).toBe(-90)
    expect(panCenter(0, 179, 0, 'e').lon).toBeLessThan(0)
    expect(panCenter(0, -179, 0, 'w').lon).toBeGreaterThan(0)
  })
})

describe('tileUrl and displayUrl', () => {
  it('builds the documented URL pattern', () => {
    expect(tileUrl(SOURCE, 9, 610, 164)).toBe(
      'https://myserver/api/raster/v1/wmts/my-layer/WorldCRS84/9/610/164.png?token=secret-token'
    )
    expect(WMTS_MATRIX_SET).toBe('WorldCRS84')
  })

  it('strips trailing slashes from serverUrl', () => {
    expect(
      tileUrl({ ...SOURCE, serverUrl: 'https://myserver/api/raster/v1/wmts///' }, 0, 1, 0)
    ).toBe('https://myserver/api/raster/v1/wmts/my-layer/WorldCRS84/0/1/0.png?token=secret-token')
  })

  it('masks only the token in displayUrl', () => {
    const shown = displayUrl(SOURCE, 9, 610, 164)
    expect(shown).toBe(
      'https://myserver/api/raster/v1/wmts/my-layer/WorldCRS84/9/610/164.png?token=***'
    )
    expect(shown).not.toContain(SOURCE.token)
    expect(shown.replace('token=***', 'token=secret-token')).toBe(tileUrl(SOURCE, 9, 610, 164))
  })
})
