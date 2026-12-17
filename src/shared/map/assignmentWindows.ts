import type { TimeWindow } from '../domain/types'

export type TimeWindowValidationError =
  | 'noWindows'
  | 'invalidMinute'
  | 'emptyDays'
  | 'duplicateDays'
  | 'invalidDay'

export interface DaysValidation {
  valid: boolean
  days?: number[] | undefined
  error?: 'emptyDays' | 'duplicateDays' | 'invalidDay'
}

export function canonicalizeDays(days: readonly number[]): DaysValidation {
  if (days.length === 0) return { valid: false, error: 'emptyDays' }
  const seen = new Set<number>()
  for (const day of days) {
    if (!Number.isInteger(day) || day < 0 || day > 6) {
      return { valid: false, error: 'invalidDay' }
    }
    if (seen.has(day)) return { valid: false, error: 'duplicateDays' }
    seen.add(day)
  }
  const sorted = [...seen].sort((a, b) => a - b)
  return { valid: true, days: sorted.length === 7 ? undefined : sorted }
}

export function validateTimeWindow(window: TimeWindow): TimeWindowValidationError | null {
  if (
    !Number.isInteger(window.startMinute) ||
    !Number.isInteger(window.endMinute) ||
    window.startMinute < 0 ||
    window.startMinute > 1439 ||
    window.endMinute < 0 ||
    window.endMinute > 1439
  ) {
    return 'invalidMinute'
  }
  if (window.days !== undefined) {
    const days = canonicalizeDays(window.days)
    if (!days.valid && days.error !== undefined) return days.error
  }
  return null
}

export function validateTimeWindows(
  windows: readonly TimeWindow[]
): TimeWindowValidationError | null {
  if (windows.length === 0) return 'noWindows'
  for (const window of windows) {
    const error = validateTimeWindow(window)
    if (error !== null) return error
  }
  return null
}

export function canonicalizeTimeWindow(window: TimeWindow): TimeWindow | null {
  if (validateTimeWindow(window) !== null) return null
  if (window.days === undefined) {
    return { startMinute: window.startMinute, endMinute: window.endMinute }
  }
  const days = canonicalizeDays(window.days)
  if (!days.valid) return null
  return days.days === undefined
    ? { startMinute: window.startMinute, endMinute: window.endMinute }
    : { startMinute: window.startMinute, endMinute: window.endMinute, days: days.days }
}
