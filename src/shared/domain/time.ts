import { resolveShelterCapacity } from './capacity'
import type { Assignment, Shelter, ShelterType, ShelterUtilization, TimeWindow } from './types'

const MINUTES_PER_DAY = 1440
const DAYS_PER_WEEK = 7

interface ActiveSegment {
  startMinute: number
  endMinute: number
  count: number
}

interface DayEvent {
  minute: number
  delta: number
}

/**
 * A full 24h day is represented by endMinute === startMinute, and normalized
 * intervals use endMinute 1440 as the exclusive midnight boundary.
 */
export function normalizeWindow(w: TimeWindow): TimeWindow[] {
  if (!isValidMinute(w.startMinute) || !isValidMinute(w.endMinute)) return []

  const days = normalizeDays(w.days)
  if (days !== undefined && days.length === 0) return []

  if (w.endMinute === w.startMinute) {
    return [makeWindow(0, MINUTES_PER_DAY, days)]
  }

  if (w.endMinute > w.startMinute) {
    return [makeWindow(w.startMinute, w.endMinute, days)]
  }

  const windows: TimeWindow[] = [makeWindow(w.startMinute, MINUTES_PER_DAY, days)]
  if (w.endMinute > 0) {
    windows.push(makeWindow(0, w.endMinute, days))
  }
  return windows
}

export function windowsOverlap(a: TimeWindow, b: TimeWindow): boolean {
  const aWindows = normalizeWindow(a)
  const bWindows = normalizeWindow(b)
  if (aWindows.length === 0 || bWindows.length === 0) return false

  for (const aWindow of aWindows) {
    for (const bWindow of bWindows) {
      if (!daysOverlap(aWindow.days, bWindow.days)) continue
      if (aWindow.startMinute < bWindow.endMinute && bWindow.startMinute < aWindow.endMinute) {
        return true
      }
    }
  }
  return false
}

export function activeCountAtMinute(
  assignments: Assignment[],
  minute: number,
  day: number
): number {
  if (!isValidMinute(minute) || !isValidDay(day)) return 0

  let total = 0
  for (const assignment of assignments) {
    const count = sanitizeCount(assignment.count)
    if (count === 0) continue

    const active = assignment.timeWindows.some((window) =>
      isWindowActiveAtMinute(window, minute, day)
    )
    if (active) total += count
  }
  return total
}

/**
 * Exact sweep-line over interval endpoints (no minute grid).
 * The peak minute is the earliest minute-of-day attaining the peak.
 */
export function peakConcurrency(assignments: Assignment[]): {
  peakPeople: number
  peakAtMinute: number
} {
  let peakPeople = 0
  let peakAtMinute = 0

  for (let day = 0; day < DAYS_PER_WEEK; day++) {
    for (const segment of buildDaySegments(assignments, day)) {
      if (segment.count > peakPeople) {
        peakPeople = segment.count
        peakAtMinute = segment.startMinute
      } else if (
        segment.count === peakPeople &&
        segment.count > 0 &&
        segment.startMinute < peakAtMinute
      ) {
        peakAtMinute = segment.startMinute
      }
    }
  }

  return { peakAtMinute, peakPeople }
}

/**
 * Each bucket is the MAX active count at any minute in that bucket, across
 * all days. It is not an average. Buckets are half-open [start, end).
 */
export function bucketProfile(assignments: Assignment[], bucketMinutes: 15 | 30 | 60): number[] {
  if (bucketMinutes !== 15 && bucketMinutes !== 30 && bucketMinutes !== 60) {
    throw new RangeError('bucketMinutes must be 15, 30, or 60')
  }

  const bucketCount = MINUTES_PER_DAY / bucketMinutes
  const profile = new Array<number>(bucketCount).fill(0)

  for (let day = 0; day < DAYS_PER_WEEK; day++) {
    for (const segment of buildDaySegments(assignments, day)) {
      if (segment.count <= 0 || segment.endMinute <= segment.startMinute) continue

      const firstBucket = Math.floor(segment.startMinute / bucketMinutes)
      const lastBucket = Math.floor((segment.endMinute - 1) / bucketMinutes)
      for (let bucket = firstBucket; bucket <= lastBucket; bucket++) {
        if (segment.count > profile[bucket]) profile[bucket] = segment.count
      }
    }
  }

  return profile
}

export function freeSlots(
  assignments: Assignment[],
  capacityPeople: number,
  day: number
): TimeWindow[] {
  if (!isValidDay(day) || !Number.isFinite(capacityPeople) || capacityPeople <= 0) {
    return []
  }

  const free: TimeWindow[] = []
  for (const segment of buildDaySegments(assignments, day)) {
    if (segment.count < capacityPeople && segment.endMinute > segment.startMinute) {
      const last = free[free.length - 1]
      if (last && last.endMinute === segment.startMinute) {
        last.endMinute = segment.endMinute
      } else {
        free.push({
          startMinute: segment.startMinute,
          endMinute: segment.endMinute,
          days: [day]
        })
      }
    }
  }
  return free
}

export function shelterUtilization(
  shelter: Shelter,
  assignments: Assignment[],
  type: ShelterType
): ShelterUtilization {
  const shelterAssignments = assignments.filter((assignment) => assignment.shelterId === shelter.id)
  const capacityPeople = resolveShelterCapacity(shelter, type).capacityPeople
  const { peakPeople } = peakConcurrency(shelterAssignments)
  const utilizationPercent = capacityPeople === 0 ? 0 : (peakPeople / capacityPeople) * 100

  let fullAtAllTimes = true
  let hasFreeCapacityAtAllTimes = true

  for (let day = 0; day < DAYS_PER_WEEK; day++) {
    for (const segment of buildDaySegments(shelterAssignments, day)) {
      if (segment.count !== capacityPeople) fullAtAllTimes = false
      if (!(segment.count < capacityPeople)) hasFreeCapacityAtAllTimes = false
    }
  }

  const freeWindows: TimeWindow[] = []
  for (let day = 0; day < DAYS_PER_WEEK; day++) {
    freeWindows.push(...freeSlots(shelterAssignments, capacityPeople, day))
  }

  return {
    shelterId: shelter.id,
    capacityPeople,
    assignedPeakPeople: peakPeople,
    utilizationPercent,
    isOverCapacity: peakPeople > capacityPeople,
    fullAtAllTimes,
    hasFreeCapacityAtAllTimes,
    freeSlots: freeWindows
  }
}

function isValidMinute(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < MINUTES_PER_DAY
}

function isValidDay(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < DAYS_PER_WEEK
}

function normalizeDays(days?: number[]): number[] | undefined {
  if (days === undefined) return undefined
  const normalized: number[] = []
  for (const day of days) {
    if (isValidDay(day) && !normalized.includes(day)) normalized.push(day)
  }
  return normalized
}

function makeWindow(
  startMinute: number,
  endMinute: number,
  days: number[] | undefined
): TimeWindow {
  return days === undefined ? { startMinute, endMinute } : { startMinute, endMinute, days }
}

function daysOverlap(aDays: number[] | undefined, bDays: number[] | undefined): boolean {
  if (aDays === undefined || bDays === undefined) return true
  return aDays.some((day) => bDays.includes(day))
}

function isWindowOnDay(window: TimeWindow, day: number): boolean {
  return window.days === undefined || window.days.includes(day)
}

function isWindowActiveAtMinute(window: TimeWindow, minute: number, day: number): boolean {
  if (!isWindowOnDay(window, day)) return false
  return normalizeWindow(window).some(
    (segment) => minute >= segment.startMinute && minute < segment.endMinute
  )
}

function sanitizeCount(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

function mergeIntervals(intervals: Array<[number, number]>): Array<[number, number]> {
  if (intervals.length <= 1) return intervals

  const sorted = [...intervals].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const merged: Array<[number, number]> = []

  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1]
    if (last && start <= last[1]) {
      last[1] = Math.max(last[1], end)
    } else {
      merged.push([start, end])
    }
  }
  return merged
}

function assignmentIntervalsOnDay(assignment: Assignment, day: number): Array<[number, number]> {
  const intervals: Array<[number, number]> = []

  for (const window of assignment.timeWindows) {
    if (!isWindowOnDay(window, day)) continue
    for (const segment of normalizeWindow(window)) {
      if (segment.endMinute > segment.startMinute) {
        intervals.push([segment.startMinute, segment.endMinute])
      }
    }
  }

  return mergeIntervals(intervals)
}

function buildDayEvents(assignments: Assignment[], day: number): DayEvent[] {
  const events: DayEvent[] = []

  for (const assignment of assignments) {
    const count = sanitizeCount(assignment.count)
    if (count === 0) continue

    for (const [start, end] of assignmentIntervalsOnDay(assignment, day)) {
      events.push({ minute: start, delta: count })
      events.push({ minute: end, delta: -count })
    }
  }

  events.sort((a, b) => a.minute - b.minute)

  const grouped: DayEvent[] = []
  for (const event of events) {
    const last = grouped[grouped.length - 1]
    if (last && last.minute === event.minute) {
      last.delta += event.delta
    } else {
      grouped.push({ ...event })
    }
  }
  return grouped
}

/**
 * Piecewise-constant active counts covering [0, 1440) for one day, built from
 * interval endpoint events rather than a per-minute grid.
 */
function buildDaySegments(assignments: Assignment[], day: number): ActiveSegment[] {
  const events = buildDayEvents(assignments, day)
  const segments: ActiveSegment[] = []
  let currentCount = 0
  let previousMinute = 0

  for (const event of events) {
    if (event.minute > previousMinute) {
      segments.push({
        startMinute: previousMinute,
        endMinute: event.minute,
        count: currentCount
      })
    }
    currentCount += event.delta
    previousMinute = event.minute
  }

  if (previousMinute < MINUTES_PER_DAY) {
    segments.push({
      startMinute: previousMinute,
      endMinute: MINUTES_PER_DAY,
      count: currentCount
    })
  }

  return segments
}
