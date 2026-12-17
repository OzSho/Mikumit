import { describe, expect, it } from 'vitest'
import {
  isPositiveFinite,
  isPositiveInteger,
  isValidIsoDate,
  parseFiniteNumber,
  validateOptionalIsoDate
} from './validation'

describe('form validation helpers', () => {
  it('parses finite numbers and rejects blanks/NaN', () => {
    expect(parseFiniteNumber(' 12.5 ')).toBe(12.5)
    expect(parseFiniteNumber('')).toBeNull()
    expect(parseFiniteNumber('abc')).toBeNull()
    expect(parseFiniteNumber('Infinity')).toBeNull()
  })

  it('checks positive finite and positive integer values', () => {
    expect(isPositiveFinite(1)).toBe(true)
    expect(isPositiveFinite(0)).toBe(false)
    expect(isPositiveFinite(null)).toBe(false)
    expect(isPositiveInteger(3)).toBe(true)
    expect(isPositiveInteger(3.5)).toBe(false)
    expect(isPositiveInteger(0)).toBe(false)
  })

  it('validates optional ISO dates strictly', () => {
    expect(isValidIsoDate('2026-12-16')).toBe(true)
    expect(isValidIsoDate('2026-02-30')).toBe(false)
    expect(isValidIsoDate('16/12/2026')).toBe(false)
    expect(validateOptionalIsoDate('')).toBe(true)
    expect(validateOptionalIsoDate(' 2026-12-16 ')).toBe(true)
    expect(validateOptionalIsoDate('bad')).toBe(false)
  })
})
