import type { ISODate, ISODateTime, TimeWindow } from '../domain/types'
import { reportStrings } from './reportStrings'

const MINUTES_PER_DAY = 1440
const DAY_LETTERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'] as const
const LTR_ISOLATE = '\u2066'
const POP_DIRECTIONAL_ISOLATE = '\u2069'

function isValidMinute(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < MINUTES_PER_DAY
}

function isValidDay(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < 7
}

function formatMinute(minute: number): string {
  const hours = Math.floor(minute / 60)
  const minutes = minute % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

function formatDayRange(start: number, end: number): string {
  return start === end ? DAY_LETTERS[start] : `${DAY_LETTERS[start]}-${DAY_LETTERS[end]}`
}

function formatDays(days: readonly number[]): string {
  const unique = Array.from(new Set(days.filter(isValidDay))).sort((a, b) => a - b)
  if (unique.length === 0) return ''

  const parts: string[] = []
  let rangeStart = unique[0]
  let rangeEnd = unique[0]

  for (let i = 1; i < unique.length; i += 1) {
    const day = unique[i]
    if (day === rangeEnd + 1) {
      rangeEnd = day
    } else {
      parts.push(formatDayRange(rangeStart, rangeEnd))
      rangeStart = day
      rangeEnd = day
    }
  }
  parts.push(formatDayRange(rangeStart, rangeEnd))
  return parts.join(',')
}

/**
 * Formats a time window for reports.
 *
 * Full-day sentinel follows D026: startMinute === endMinute (any value in
 * 0..1439, including (0, 0)) means a full 24-hour day. `days === undefined`
 * is a modifier meaning all days and never turns a window into full-day.
 * Out-of-range values (including endMinute === 1440) render defensively as "—".
 */
export function formatReportTimeWindow(window: TimeWindow): string {
  if (!isValidMinute(window.startMinute) || !isValidMinute(window.endMinute)) {
    return reportStrings.time.invalid
  }

  let timePart: string
  if (window.startMinute === window.endMinute) {
    timePart = reportStrings.time.fullDay
  } else if (window.endMinute > window.startMinute) {
    timePart = `${LTR_ISOLATE}${formatMinute(window.startMinute)}–${formatMinute(window.endMinute)}${POP_DIRECTIONAL_ISOLATE}`
  } else {
    timePart = `${LTR_ISOLATE}${formatMinute(window.startMinute)}–${formatMinute(window.endMinute)}${POP_DIRECTIONAL_ISOLATE}${reportStrings.time.wrapSuffix}`
  }

  const dayPart =
    window.days === undefined ? '' : formatDays(window.days)
  return dayPart.length > 0 ? `${dayPart} ${timePart}` : timePart
}

export function formatReportTimeWindows(windows: readonly TimeWindow[]): string {
  if (windows.length === 0) return reportStrings.time.noWindows
  return windows.map(formatReportTimeWindow).join('; ')
}

const heDateFormatter = new Intl.DateTimeFormat('he-IL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
})

const heDateTimeFormatter = new Intl.DateTimeFormat('he-IL', {
  dateStyle: 'short',
  timeStyle: 'short'
})

export function formatReportDate(isoDate: ISODate | undefined): string {
  if (typeof isoDate !== 'string') return reportStrings.unknown.notSet
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (match === null) return reportStrings.unknown.notSet
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return reportStrings.unknown.notSet
  }
  return heDateFormatter.format(date)
}

export function formatReportDateTime(iso: ISODateTime): string {
  if (typeof iso !== 'string' || iso.length === 0) return reportStrings.unknown.notSet
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return reportStrings.unknown.notSet
  return heDateTimeFormatter.format(date)
}

export function formatReportNumber(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return '0'
  return Number.isInteger(value) ? String(value) : value.toFixed(digits)
}

export function formatReportPercent(value: number): string {
  if (!Number.isFinite(value)) return '0.0%'
  return `${value.toFixed(1)}%`
}
