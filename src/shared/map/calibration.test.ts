import { describe, expect, it } from 'vitest'
import {
  buildCalibrationPreview,
  MIN_CALIBRATION_METERS,
  parseCalibrationMeters
} from './calibration'

describe('parseCalibrationMeters', () => {
  it('accepts positive finite meters at or above the minimum', () => {
    expect(parseCalibrationMeters('10')).toBe(10)
    expect(parseCalibrationMeters(' 0.01 ')).toBe(0.01)
    expect(parseCalibrationMeters('2.5')).toBe(2.5)
  })

  it('rejects empty, non-numeric, too-small, and non-finite values', () => {
    expect(MIN_CALIBRATION_METERS).toBe(0.01)
    expect(parseCalibrationMeters('')).toBeNull()
    expect(parseCalibrationMeters('   ')).toBeNull()
    expect(parseCalibrationMeters('abc')).toBeNull()
    expect(parseCalibrationMeters('0')).toBeNull()
    expect(parseCalibrationMeters('-5')).toBeNull()
    expect(parseCalibrationMeters('0.009')).toBeNull()
    expect(parseCalibrationMeters('Infinity')).toBeNull()
    expect(parseCalibrationMeters('NaN')).toBeNull()
  })
})

describe('buildCalibrationPreview', () => {
  it('computes pixelsPerMeter and mm/px for a valid calibration', () => {
    const preview = buildCalibrationPreview({ x: 0, y: 0 }, { x: 100, y: 0 }, 10)
    expect(preview).not.toBeNull()
    expect(preview?.pixelDistance).toBeCloseTo(100, 10)
    expect(preview?.pixelsPerMeter).toBeCloseTo(10, 10)
    expect(preview?.mmPerPixel).toBeCloseTo(100, 10)
  })

  it('handles diagonal point pairs', () => {
    const preview = buildCalibrationPreview({ x: 0, y: 0 }, { x: 30, y: 40 }, 5)
    expect(preview?.pixelDistance).toBe(50)
    expect(preview?.pixelsPerMeter).toBe(10)
    expect(preview?.mmPerPixel).toBeCloseTo(100, 10)
  })

  it('returns null for identical points, invalid meters, or below minimum', () => {
    expect(buildCalibrationPreview({ x: 5, y: 5 }, { x: 5, y: 5 }, 10)).toBeNull()
    expect(buildCalibrationPreview({ x: 0, y: 0 }, { x: 100, y: 0 }, 0)).toBeNull()
    expect(buildCalibrationPreview({ x: 0, y: 0 }, { x: 100, y: 0 }, 0.009)).toBeNull()
    expect(buildCalibrationPreview({ x: 0, y: 0 }, { x: 100, y: 0 }, Number.NaN)).toBeNull()
  })
})
