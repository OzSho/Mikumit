import { describe, expect, it } from 'vitest'
import { formatMeters, measureDistanceMeters } from './measure'

describe('measureDistanceMeters', () => {
  it('measures local meter coordinates using the node pixelsPerMeter', () => {
    // 10 px/m: a 20 m local span corresponds to 200 px.
    expect(measureDistanceMeters({ x: 0, y: 0 }, { x: 20, y: 0 }, 10)).toBeCloseTo(20, 10)
    expect(measureDistanceMeters({ x: 0, y: 0 }, { x: 3, y: 4 }, 10)).toBeCloseTo(5, 10)
  })

  it('returns the entered calibration distance for the calibration pair', () => {
    // 100 px = 10 m => 10 px/m; points 10 m and 30 m apart in local meters read 20 m.
    expect(measureDistanceMeters({ x: 10, y: 10 }, { x: 30, y: 10 }, 10)).toBeCloseTo(20, 10)
  })

  it('returns null for uncalibrated or invalid pixelsPerMeter', () => {
    expect(measureDistanceMeters({ x: 0, y: 0 }, { x: 1, y: 0 }, 0)).toBeNull()
    expect(measureDistanceMeters({ x: 0, y: 0 }, { x: 1, y: 0 }, -5)).toBeNull()
    expect(measureDistanceMeters({ x: 0, y: 0 }, { x: 1, y: 0 }, Number.NaN)).toBeNull()
    expect(
      measureDistanceMeters({ x: 0, y: 0 }, { x: 1, y: 0 }, Number.POSITIVE_INFINITY)
    ).toBeNull()
  })

  it('returns null for non-finite points', () => {
    expect(measureDistanceMeters({ x: Number.NaN, y: 0 }, { x: 1, y: 0 }, 10)).toBeNull()
    expect(
      measureDistanceMeters({ x: 0, y: 0 }, { x: 1, y: Number.POSITIVE_INFINITY }, 10)
    ).toBeNull()
  })
})

describe('formatMeters', () => {
  it('formats with two decimals and meter suffix', () => {
    expect(formatMeters(20)).toBe('20.00 m')
    expect(formatMeters(0.5)).toBe('0.50 m')
    expect(formatMeters(12.345)).toBe('12.35 m')
  })
})
