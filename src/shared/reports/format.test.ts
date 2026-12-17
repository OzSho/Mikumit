import { describe, expect, it } from 'vitest'
import {
  formatReportDate,
  formatReportDateTime,
  formatReportNumber,
  formatReportPercent,
  formatReportTimeWindow,
  formatReportTimeWindows
} from './format'

describe('formatReportTimeWindow', () => {
  it('treats start === end as the D026 full-day sentinel', () => {
    expect(formatReportTimeWindow({ startMinute: 0, endMinute: 0 })).toBe('כל היום')
    expect(formatReportTimeWindow({ startMinute: 540, endMinute: 540 })).toBe('כל היום')
    expect(formatReportTimeWindow({ startMinute: 120, endMinute: 120, days: [0, 1] })).toBe(
      'א-ב כל היום'
    )
  })

  it('renders omitted days as a modifier only (no day suffix)', () => {
    expect(formatReportTimeWindow({ startMinute: 480, endMinute: 840 })).toBe(
      '\u206608:00–14:00\u2069'
    )
  })

  it('renders wrap-around with the midnight suffix', () => {
    expect(formatReportTimeWindow({ startMinute: 1320, endMinute: 360 })).toBe(
      '\u206622:00–06:00\u2069 (חוצה חצות)'
    )
  })

  it('range-compresses Hebrew day letters', () => {
    expect(
      formatReportTimeWindow({ startMinute: 480, endMinute: 840, days: [0, 1, 2, 3, 4] })
    ).toBe('א-ה \u206608:00–14:00\u2069')
    expect(
      formatReportTimeWindow({ startMinute: 480, endMinute: 840, days: [0, 2, 4] })
    ).toBe('א,ג,ה \u206608:00–14:00\u2069')
    expect(
      formatReportTimeWindow({ startMinute: 480, endMinute: 840, days: [6] })
    ).toBe('ש \u206608:00–14:00\u2069')
  })

  it('renders out-of-range values defensively as an em dash', () => {
    expect(formatReportTimeWindow({ startMinute: 0, endMinute: 1440 })).toBe('—')
    expect(formatReportTimeWindow({ startMinute: -1, endMinute: 60 })).toBe('—')
    expect(formatReportTimeWindow({ startMinute: 60, endMinute: 1441 })).toBe('—')
  })
})

describe('formatReportTimeWindows', () => {
  it('joins multiple windows with a semicolon', () => {
    expect(
      formatReportTimeWindows([
        { startMinute: 480, endMinute: 840 },
        { startMinute: 840, endMinute: 1020, days: [0, 1, 2, 3, 4] }
      ])
    ).toBe('\u206608:00–14:00\u2069; א-ה \u206614:00–17:00\u2069')
  })

  it('renders an empty list defensively', () => {
    expect(formatReportTimeWindows([])).toBe('ללא חלונות זמן')
  })
})

describe('report dates and numbers', () => {
  it('formats ISO dates and rejects invalid values', () => {
    const formatted = formatReportDate('2026-01-05')
    expect(formatted).not.toBe('2026-01-05')
    expect(formatted).toContain('2026')
    expect(formatReportDate(undefined)).toBe('לא הוגדר')
    expect(formatReportDate('2026-02-30')).toBe('לא הוגדר')
    expect(formatReportDate('not-a-date')).toBe('לא הוגדר')
  })

  it('formats ISO datetimes for the header', () => {
    const formatted = formatReportDateTime('2026-06-16T10:30:00.000Z')
    expect(formatted).not.toBe('לא הוגדר')
    expect(formatted.length).toBeGreaterThan(0)
    expect(formatReportDateTime('bad')).toBe('לא הוגדר')
  })

  it('formats numbers and percents with one decimal for percents', () => {
    expect(formatReportNumber(10)).toBe('10')
    expect(formatReportNumber(62.441, 1)).toBe('62.4')
    expect(formatReportPercent(73.456)).toBe('73.5%')
    expect(formatReportPercent(0)).toBe('0.0%')
  })
})
