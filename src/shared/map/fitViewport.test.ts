import { describe, expect, it } from 'vitest'
import { distance, pixelsPerMeterFromCalibration, pxToMeters } from '../domain/geometry'
import {
  fitViewport,
  localToScreen,
  MAX_VIEWPORT_SCALE,
  MIN_VIEWPORT_SCALE,
  screenToLocal,
  type PaneSize,
  type Viewport
} from './fitViewport'

describe('fitViewport', () => {
  it('fits a landscape image in a known pane', () => {
    // 1000x500 px at 10 px/m = 100x50 m; pane 800x600 => scale 8 px/m.
    expect(fitViewport(1000, 500, 10, 800, 600, 0)).toEqual({ tx: 0, ty: 100, scale: 8 })
  })

  it('fits a portrait image and centers it horizontally', () => {
    // 500x1000 px at 10 px/m = 50x100 m; pane 800x600 => height-limited scale 6.
    expect(fitViewport(500, 1000, 10, 800, 600, 0)).toEqual({ tx: 250, ty: 0, scale: 6 })
  })

  it('subtracts padding from the available pane and centers within the full pane', () => {
    // Available 700x500; scale min(700/100, 500/50) = 7.
    expect(fitViewport(1000, 500, 10, 800, 600, 50)).toEqual({ tx: 50, ty: 125, scale: 7 })
  })

  it('clamps huge fit scales to MAX_VIEWPORT_SCALE', () => {
    const result = fitViewport(1, 1, 1, 10_000_000, 10_000_000, 0)
    expect(result.scale).toBe(MAX_VIEWPORT_SCALE)
    expect(result.tx).toBe((10_000_000 - MAX_VIEWPORT_SCALE) / 2)
    expect(result.ty).toBe((10_000_000 - MAX_VIEWPORT_SCALE) / 2)
  })

  it('clamps tiny fit scales to MIN_VIEWPORT_SCALE', () => {
    const result = fitViewport(1e12, 1e12, 1, 1000, 1000, 0)
    expect(result.scale).toBe(MIN_VIEWPORT_SCALE)
  })

  it('throws for invalid dimensions, scales, pane sizes, and padding', () => {
    const invalidCases: Array<[number, number, number, number, number, number]> = [
      [0, 500, 10, 800, 600, 0],
      [1000, -1, 10, 800, 600, 0],
      [1000, 500, 0, 800, 600, 0],
      [1000, 500, 10, 0, 600, 0],
      [1000, 500, 10, 800, 600, -1],
      [1000, 500, 10, 800, 600, 300],
      [Number.NaN, 500, 10, 800, 600, 0]
    ]

    for (const args of invalidCases) {
      expect(() => fitViewport(...args)).toThrow(/viewport\.invalidInput/)
    }
  })
})

describe('localToScreen / screenToLocal', () => {
  const pane: PaneSize = { width: 800, height: 600 }
  const viewport: Viewport = { tx: 10, ty: 20, scale: 2 }

  it('applies screen = local * scale + translation', () => {
    expect(localToScreen({ x: 5, y: 6 }, viewport, pane)).toEqual({ x: 20, y: 32 })
  })

  it('round-trips a point through both directions', () => {
    const local = { x: 123.45, y: 67.89 }
    const screen = localToScreen(local, viewport, pane)
    const restored = screenToLocal(screen, viewport, pane)
    expect(restored.x).toBeCloseTo(local.x, 10)
    expect(restored.y).toBeCloseTo(local.y, 10)
  })

  it('validates points, viewport, and pane', () => {
    expect(() => localToScreen({ x: Number.NaN, y: 0 }, viewport, pane)).toThrow(
      /viewport\.invalidInput/
    )
    expect(() => screenToLocal({ x: 0, y: 0 }, { ...viewport, scale: 0 }, pane)).toThrow(
      /viewport\.invalidInput/
    )
    expect(() => localToScreen({ x: 0, y: 0 }, viewport, { width: 0, height: 600 })).toThrow(
      /viewport\.invalidInput/
    )
  })

  it('does not depend on pane size for the affine mapping itself', () => {
    const point = { x: 5, y: 6 }
    expect(localToScreen(point, viewport, { width: 100, height: 200 })).toEqual(
      localToScreen(point, viewport, { width: 1600, height: 900 })
    )
  })
})

describe('calibration-to-measurement pipeline', () => {
  it('reads a 200 px span as 20 m when 100 px = 10 m', () => {
    const pixelsPerMeter = pixelsPerMeterFromCalibration({ x: 0, y: 0 }, { x: 100, y: 0 }, 10)
    expect(pixelsPerMeter).toBe(10)

    const pane: PaneSize = { width: 800, height: 600 }
    const viewport = fitViewport(1000, 500, pixelsPerMeter, pane.width, pane.height, 20)

    const clickAPx = { x: 100, y: 100 }
    const clickBPx = { x: 300, y: 100 }
    const localA = pxToMeters(clickAPx, pixelsPerMeter)
    const localB = pxToMeters(clickBPx, pixelsPerMeter)

    const screenA = localToScreen(localA, viewport, pane)
    const screenB = localToScreen(localB, viewport, pane)
    const backA = screenToLocal(screenA, viewport, pane)
    const backB = screenToLocal(screenB, viewport, pane)

    expect(distance(backA, backB)).toBeCloseTo(20, 10)
  })
})
