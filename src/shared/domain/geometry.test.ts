import { describe, expect, it } from 'vitest'
import { distance, metersToPx, pixelsPerMeterFromCalibration, pxToMeters } from './geometry'

describe('distance', () => {
  it('returns 0 for identical points', () => {
    expect(distance({ x: 4, y: -2 }, { x: 4, y: -2 })).toBe(0)
  })

  it('computes horizontal, vertical, and diagonal distances', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 0 })).toBe(3)
    expect(distance({ x: 0, y: 0 }, { x: 0, y: 4 })).toBe(4)
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
    expect(distance({ x: -1, y: -1 }, { x: 2, y: 3 })).toBe(5)
  })

  it('handles fractional coordinates', () => {
    expect(distance({ x: 0.5, y: 0.5 }, { x: 1.5, y: 1.5 })).toBeCloseTo(Math.SQRT2)
  })

  it('propagates NaN and non-finite coordinates', () => {
    expect(distance({ x: Number.NaN, y: 0 }, { x: 0, y: 0 })).toBeNaN()
    expect(distance({ x: Number.POSITIVE_INFINITY, y: 0 }, { x: 0, y: 0 })).toBe(
      Number.POSITIVE_INFINITY
    )
  })
})

describe('pixelsPerMeterFromCalibration', () => {
  it('computes the scale from a horizontal pixel distance', () => {
    expect(pixelsPerMeterFromCalibration({ x: 0, y: 0 }, { x: 200, y: 0 }, 20)).toBe(10)
  })

  it('computes the scale from a vertical pixel distance', () => {
    expect(pixelsPerMeterFromCalibration({ x: 4, y: 5 }, { x: 4, y: 105 }, 10)).toBe(10)
  })

  it('computes the scale from a diagonal pixel distance', () => {
    expect(pixelsPerMeterFromCalibration({ x: 0, y: 0 }, { x: 3, y: 4 }, 2)).toBe(2.5)
  })

  it('supports fractional real distances', () => {
    expect(pixelsPerMeterFromCalibration({ x: 0, y: 0 }, { x: 5, y: 0 }, 2.5)).toBe(2)
  })

  it('rejects a zero-length pixel calibration line', () => {
    expect(() => pixelsPerMeterFromCalibration({ x: 10, y: 10 }, { x: 10, y: 10 }, 5)).toThrowError(
      'geometry.invalidCalibration'
    )
  })

  it('rejects zero, negative, NaN, and non-finite real distances', () => {
    for (const realMeters of [
      0,
      -5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY
    ]) {
      expect(() =>
        pixelsPerMeterFromCalibration({ x: 0, y: 0 }, { x: 10, y: 0 }, realMeters)
      ).toThrowError(RangeError)
    }
  })

  it('rejects non-finite calibration points', () => {
    expect(() =>
      pixelsPerMeterFromCalibration({ x: Number.NaN, y: 0 }, { x: 10, y: 0 }, 5)
    ).toThrowError(RangeError)
    expect(() =>
      pixelsPerMeterFromCalibration({ x: 0, y: 0 }, { x: 10, y: Number.POSITIVE_INFINITY }, 5)
    ).toThrowError(RangeError)
  })
})

describe('pxToMeters', () => {
  it('converts pixels to meters using the scale', () => {
    expect(pxToMeters({ x: 100, y: 200 }, 10)).toEqual({ x: 10, y: 20 })
  })

  it('handles negative and fractional coordinates', () => {
    expect(pxToMeters({ x: -50, y: 12.5 }, 2.5)).toEqual({ x: -20, y: 5 })
  })

  it('does not mutate the input point', () => {
    const point = { x: 100, y: 200 }
    const before = structuredClone(point)
    pxToMeters(point, 10)
    expect(point).toEqual(before)
  })

  it('propagates non-finite point coordinates', () => {
    const result = pxToMeters({ x: Number.NaN, y: 20 }, 10)
    expect(result.x).toBeNaN()
    expect(result.y).toBe(2)
  })

  it('rejects zero, negative, NaN, and non-finite scales', () => {
    for (const scale of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(() => pxToMeters({ x: 100, y: 200 }, scale)).toThrowError(
        'geometry.invalidPixelsPerMeter'
      )
    }
  })
})

describe('metersToPx', () => {
  it('converts meters to pixels using the scale', () => {
    expect(metersToPx({ x: 10, y: 20 }, 10)).toEqual({ x: 100, y: 200 })
  })

  it('handles negative and fractional coordinates', () => {
    expect(metersToPx({ x: -20, y: 5 }, 2.5)).toEqual({ x: -50, y: 12.5 })
  })

  it('does not mutate the input point', () => {
    const point = { x: 10, y: 20 }
    const before = structuredClone(point)
    metersToPx(point, 10)
    expect(point).toEqual(before)
  })

  it('round-trips with pxToMeters', () => {
    const scale = 7.5
    const pixels = { x: 123.4, y: -56.7 }
    const meters = pxToMeters(pixels, scale)
    const roundTrip = metersToPx(meters, scale)
    expect(roundTrip.x).toBeCloseTo(pixels.x)
    expect(roundTrip.y).toBeCloseTo(pixels.y)
  })

  it('propagates non-finite point coordinates', () => {
    const result = metersToPx({ x: 10, y: Number.NaN }, 10)
    expect(result.x).toBe(100)
    expect(result.y).toBeNaN()
  })

  it('rejects zero, negative, NaN, and non-finite scales', () => {
    for (const scale of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(() => metersToPx({ x: 10, y: 20 }, scale)).toThrowError(RangeError)
    }
  })
})
