import { describe, expect, it } from 'vitest'
import {
  canonicalizeDays,
  canonicalizeTimeWindow,
  validateTimeWindow,
  validateTimeWindows
} from './assignmentWindows'

describe('assignmentWindows', () => {
  it('canonicalizes all 7 days to undefined', () => {
    expect(canonicalizeDays([0, 1, 2, 3, 4, 5, 6])).toEqual({
      valid: true,
      days: undefined
    })
    expect(canonicalizeTimeWindow({ startMinute: 480, endMinute: 840, days: [0, 1, 2, 3, 4, 5, 6] })).toEqual({
      startMinute: 480,
      endMinute: 840
    })
  })

  it('sorts partial day arrays ascending', () => {
    expect(canonicalizeDays([6, 0, 2])).toEqual({ valid: true, days: [0, 2, 6] })
    expect(canonicalizeTimeWindow({ startMinute: 0, endMinute: 0, days: [6, 0, 2] })).toEqual({
      startMinute: 0,
      endMinute: 0,
      days: [0, 2, 6]
    })
  })

  it('validates minutes inside 0..1439 and integer-only', () => {
    expect(validateTimeWindow({ startMinute: -1, endMinute: 0 })).toBe('invalidMinute')
    expect(validateTimeWindow({ startMinute: 0, endMinute: 1440 })).toBe('invalidMinute')
    expect(validateTimeWindow({ startMinute: 1.5, endMinute: 0 })).toBe('invalidMinute')
    expect(validateTimeWindow({ startMinute: 0, endMinute: 1439 })).toBeNull()
  })

  it('rejects empty, duplicate, and invalid day arrays', () => {
    expect(canonicalizeDays([])).toEqual({ valid: false, error: 'emptyDays' })
    expect(canonicalizeDays([1, 1])).toEqual({ valid: false, error: 'duplicateDays' })
    expect(canonicalizeDays([7])).toEqual({ valid: false, error: 'invalidDay' })
    expect(validateTimeWindow({ startMinute: 0, endMinute: 0, days: [] })).toBe('emptyDays')
    expect(validateTimeWindow({ startMinute: 0, endMinute: 0, days: [1, 1] })).toBe(
      'duplicateDays'
    )
  })

  it('requires at least one window', () => {
    expect(validateTimeWindows([])).toBe('noWindows')
    expect(validateTimeWindows([{ startMinute: 0, endMinute: 0 }])).toBeNull()
  })
})
