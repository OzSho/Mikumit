import { describe, expect, it } from 'vitest'
import type { AlertSource } from './types'
import { defaultRadiusMeters, resolveRadius } from './radius'

const defaultSettings = { walkSpeedMps: 1.3, safetyFactor: 0.8 }

describe('defaultRadiusMeters', () => {
  it('matches the SPEC examples with the default settings', () => {
    expect(defaultRadiusMeters(90, 1.3, 0.8)).toBeCloseTo(93.6)
    expect(defaultRadiusMeters(60, 1.3, 0.8)).toBeCloseTo(62.4)
  })

  it('supports custom speed and safety factor', () => {
    expect(defaultRadiusMeters(30, 1.5, 0.9)).toBeCloseTo(40.5)
  })

  it('returns 0 for zero, negative, or invalid inputs', () => {
    expect(defaultRadiusMeters(0, 1.3, 0.8)).toBe(0)
    expect(defaultRadiusMeters(-60, 1.3, 0.8)).toBe(0)
    expect(defaultRadiusMeters(60, 0, 0.8)).toBe(0)
    expect(defaultRadiusMeters(60, -1.3, 0.8)).toBe(0)
    expect(defaultRadiusMeters(60, 1.3, 0)).toBe(0)
    expect(defaultRadiusMeters(60, 1.3, -0.8)).toBe(0)
    expect(defaultRadiusMeters(Number.NaN, 1.3, 0.8)).toBe(0)
    expect(defaultRadiusMeters(60, Number.NaN, 0.8)).toBe(0)
    expect(defaultRadiusMeters(60, 1.3, Number.NaN)).toBe(0)
    expect(defaultRadiusMeters(Number.POSITIVE_INFINITY, 1.3, 0.8)).toBe(0)
  })
})

describe('resolveRadius', () => {
  it('returns the default radius when no override is provided', () => {
    const result = resolveRadius({
      alertSeconds: 90,
      alertSource: 'mapDefault',
      settings: defaultSettings
    })
    expect(result.defaultRadiusMeters).toBeCloseTo(93.6)
    expect(result.effectiveRadiusMeters).toBeCloseTo(93.6)
    expect(result.clamped).toBe(false)
    expect(result.warning).toBeUndefined()
  })

  it('does not change the formula based on alertSource', () => {
    for (const alertSource of ['mapDefault', 'alertZone', 'manual'] as AlertSource[]) {
      const result = resolveRadius({
        alertSeconds: 60,
        alertSource,
        settings: defaultSettings
      })
      expect(result.defaultRadiusMeters).toBeCloseTo(62.4)
      expect(result.effectiveRadiusMeters).toBeCloseTo(62.4)
      expect(result.clamped).toBe(false)
      expect(result.warning).toBeUndefined()
    }
  })

  it('accepts a smaller manual override as-is', () => {
    const result = resolveRadius({
      alertSeconds: 90,
      alertSource: 'manual',
      manualOverrideMeters: 50,
      settings: defaultSettings
    })
    expect(result.defaultRadiusMeters).toBeCloseTo(93.6)
    expect(result.effectiveRadiusMeters).toBe(50)
    expect(result.clamped).toBe(false)
    expect(result.warning).toBeUndefined()
  })

  it('accepts an override equal to the default without clamping', () => {
    const defaultRadius = defaultRadiusMeters(90, 1.3, 0.8)
    const result = resolveRadius({
      alertSeconds: 90,
      alertSource: 'manual',
      manualOverrideMeters: defaultRadius,
      settings: defaultSettings
    })
    expect(result.effectiveRadiusMeters).toBe(defaultRadius)
    expect(result.clamped).toBe(false)
    expect(result.warning).toBeUndefined()
  })

  it('clamps a larger manual override to the default with a warning', () => {
    const result = resolveRadius({
      alertSeconds: 90,
      alertSource: 'manual',
      manualOverrideMeters: 200,
      settings: defaultSettings
    })
    expect(result.defaultRadiusMeters).toBeCloseTo(93.6)
    expect(result.effectiveRadiusMeters).toBeCloseTo(93.6)
    expect(result.clamped).toBe(true)
    expect(result.warning).toBe('radius.overrideClamped')
  })

  it('clamps a positive override to a zero default with a warning', () => {
    const result = resolveRadius({
      alertSeconds: 0,
      alertSource: 'manual',
      manualOverrideMeters: 10,
      settings: defaultSettings
    })
    expect(result.defaultRadiusMeters).toBe(0)
    expect(result.effectiveRadiusMeters).toBe(0)
    expect(result.clamped).toBe(true)
    expect(result.warning).toBe('radius.overrideClamped')
  })

  it('throws for zero or negative overrides', () => {
    for (const manualOverrideMeters of [0, -1]) {
      expect(() =>
        resolveRadius({
          alertSeconds: 90,
          alertSource: 'manual',
          manualOverrideMeters,
          settings: defaultSettings
        })
      ).toThrowError('radius.invalidOverride')
    }
  })

  it('throws for NaN and non-finite overrides', () => {
    for (const manualOverrideMeters of [
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY
    ]) {
      expect(() =>
        resolveRadius({
          alertSeconds: 90,
          alertSource: 'manual',
          manualOverrideMeters,
          settings: defaultSettings
        })
      ).toThrowError(RangeError)
    }
  })

  it('returns a zero default for invalid inputs when there is no override', () => {
    const result = resolveRadius({
      alertSeconds: Number.NaN,
      alertSource: 'mapDefault',
      settings: defaultSettings
    })
    expect(result).toEqual({
      defaultRadiusMeters: 0,
      effectiveRadiusMeters: 0,
      clamped: false
    })
  })
})
