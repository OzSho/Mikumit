import type { TimeWindow } from '../../../shared/domain/types'
import { he } from '../i18n/he'
import { formatBidiTemplate, isolateBidiText } from '../ui/bidi'

export function formatMinuteOfDay(minute: number): string {
  const normalized = ((Math.trunc(minute) % 1440) + 1440) % 1440
  const hours = Math.floor(normalized / 60)
  const minutes = normalized % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export function parseTimeInput(raw: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(raw.trim())
  if (match === null) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return null
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null
  return hours * 60 + minutes
}

function formatDays(days: number[] | undefined): string {
  if (days === undefined || days.length === 7) return he.time.allDays
  return days
    .map((day) => he.days.short[day] ?? '')
    .filter((label) => label.length > 0)
    .join(', ')
}

export function formatTimeWindow(window: TimeWindow): string {
  const time =
    window.startMinute === window.endMinute
      ? he.time.fullDay
      : isolateBidiText(
          `${formatMinuteOfDay(window.startMinute)}–${formatMinuteOfDay(window.endMinute)}`
        )
  return `${formatDays(window.days)} ${time}`
}

export function formatTimeWindows(windows: readonly TimeWindow[]): string {
  if (windows.length === 0) return he.time.noWindows
  return windows.map(formatTimeWindow).join(' · ')
}

export function formatDecimal(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return '0'
  return Number.isInteger(value) ? String(value) : value.toFixed(digits)
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return '0%'
  return `${formatDecimal(value, 1)}%`
}

export function formatPeakBlockedMessage(
  peakPeople: number,
  peakAtMinute: number,
  headcount: number
): string {
  return formatBidiTemplate(he.assignment.peakBlocked, {
    peak: peakPeople,
    minute: formatMinuteOfDay(peakAtMinute),
    headcount
  })
}

export function formatAssignmentDistance(distanceMeters: number, radiusMeters: number): string {
  return formatBidiTemplate(he.assignment.distance, {
    distance: formatDecimal(distanceMeters, 1),
    radius: formatDecimal(radiusMeters, 1)
  })
}

export function formatShelterWarning(peak: number, capacity: number): string {
  return formatBidiTemplate(he.assignment.shelterWarning, { peak, capacity })
}
