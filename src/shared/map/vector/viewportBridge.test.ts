import { describe, expect, it } from 'vitest'
import {
  WORLD_TILE_PX,
  fitVectorPane,
  mapLibreToViewport,
  viewportToMapLibre
} from './viewportBridge'
import { metersToLonLat, type VectorBounds } from './geoFrame'

const TEL_AVIV: VectorBounds = {
  north: 32.09,
  south: 32.08,
  east: 34.79,
  west: 34.77
}
const PANE = { width: 800, height: 600 }

describe('viewportBridge', () => {
  it('roundtrips viewport -> MapLibre -> viewport at multiple zoom levels', () => {
    for (const scale of [0.5, 2, 10, 40, 200]) {
      for (const tx of [-1200, 0, 340]) {
        for (const ty of [-800, 0, 210]) {
          const map = viewportToMapLibre(tx, ty, scale, TEL_AVIV, PANE.width, PANE.height)
          const back = mapLibreToViewport(map.center, map.zoom, TEL_AVIV, PANE.width, PANE.height)
          expect(back.tx).toBeCloseTo(tx, 6)
          expect(back.ty).toBeCloseTo(ty, 6)
          expect(back.scale).toBeCloseTo(scale, 8)
        }
      }
    }
  })

  it('uses the 512px MapLibre world convention at zoom 0', () => {
    expect(WORLD_TILE_PX).toBe(512)
    const bounds: VectorBounds = { north: 0.0045, south: -0.0045, east: 0.0045, west: -0.0045 }
    // At zoom 0, 512 px cover 360 degrees; one degree lon = 111320 m at the equator.
    const scale = WORLD_TILE_PX / (360 * 111320)
    const widthM = 0.009 * 111320
    const heightM = 0.009 * 111132
    const view = viewportToMapLibre(
      200 - (widthM * scale) / 2,
      150 - (heightM * scale) / 2,
      scale,
      bounds,
      400,
      300
    )
    expect(view.zoom).toBeCloseTo(0, 10)
    expect(view.center[0]).toBeCloseTo(0, 6)
    expect(view.center[1]).toBeCloseTo(0, 6)
  })

  it('doubles pixels per meter per zoom level', () => {
    const a = viewportToMapLibre(0, 0, 4, TEL_AVIV, 800, 600)
    const b = viewportToMapLibre(0, 0, 8, TEL_AVIV, 800, 600)
    expect(b.zoom - a.zoom).toBeCloseTo(1, 10)
  })

  it('maps the pane center to the expected lon/lat', () => {
    const view = viewportToMapLibre(0, 0, 10, TEL_AVIV, PANE.width, PANE.height)
    const expected = metersToLonLat(
      { x: PANE.width / 2 / 10, y: PANE.height / 2 / 10 },
      TEL_AVIV
    )
    expect(view.center[0]).toBeCloseTo(expected.lon, 10)
    expect(view.center[1]).toBeCloseTo(expected.lat, 10)
  })

  it('works for small and large bounds and different latitudes', () => {
    const boundsList: VectorBounds[] = [
      { north: 32.085, south: 32.08495, east: 34.78185, west: 34.7818 },
      { north: 33.3, south: 29.5, east: 35.9, west: 34.2 },
      { north: 60.01, south: 60, east: 25.01, west: 25 }
    ]
    for (const bounds of boundsList) {
      const map = viewportToMapLibre(10, -20, 3, bounds, 640, 480)
      const back = mapLibreToViewport(map.center, map.zoom, bounds, 640, 480)
      expect(back.tx).toBeCloseTo(10, 6)
      expect(back.ty).toBeCloseTo(-20, 6)
      expect(back.scale).toBeCloseTo(3, 8)
    }
  })

  it('fits vector bounds into a pane', () => {
    const fitted = fitVectorPane(TEL_AVIV, 800, 600, 24)
    expect(fitted.scale).toBeGreaterThan(0)
    const widthM = (TEL_AVIV.east - TEL_AVIV.west) * 111320 * Math.cos((32.085 * Math.PI) / 180)
    const heightM = (TEL_AVIV.north - TEL_AVIV.south) * 111132
    expect(widthM * fitted.scale).toBeLessThanOrEqual(800 - 48 + 1e-6)
    expect(heightM * fitted.scale).toBeLessThanOrEqual(600 - 48 + 1e-6)
  })

  it('rejects invalid inputs', () => {
    expect(() => viewportToMapLibre(0, 0, 0, TEL_AVIV, 800, 600)).toThrow()
    expect(() => viewportToMapLibre(0, 0, 1, TEL_AVIV, 0, 600)).toThrow()
    expect(() => mapLibreToViewport([34.78, 32.08], Number.NaN, TEL_AVIV, 800, 600)).toThrow()
  })
})
