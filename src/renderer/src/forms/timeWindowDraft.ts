import type { TimeWindow } from '../../../shared/domain/types'
import { canonicalizeTimeWindow, validateTimeWindow } from '../../../shared/map/assignmentWindows'
import { formatMinuteOfDay, parseTimeInput } from '../panels/format'

export interface WindowDraft {
  start: string
  end: string
  days: number[]
}

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]

export function createDefaultWindowDraft(): WindowDraft {
  return { start: '00:00', end: '00:00', days: [...ALL_DAYS] }
}

export function draftToWindow(draft: WindowDraft): TimeWindow | null {
  const startMinute = parseTimeInput(draft.start)
  const endMinute = parseTimeInput(draft.end)
  if (startMinute === null || endMinute === null) return null
  if (draft.days.length === 0) return null
  const raw: TimeWindow = {
    startMinute,
    endMinute,
    days: [...draft.days]
  }
  if (validateTimeWindow(raw) !== null) return null
  return canonicalizeTimeWindow(raw)
}

export function draftWindowFromPersisted(window: TimeWindow): WindowDraft {
  return {
    start: formatMinuteOfDay(window.startMinute),
    end: formatMinuteOfDay(window.endMinute),
    days: window.days === undefined ? [...ALL_DAYS] : [...window.days].sort((a, b) => a - b)
  }
}

export function draftsToWindows(drafts: readonly WindowDraft[]): TimeWindow[] | null {
  if (drafts.length === 0) return null
  const windows: TimeWindow[] = []
  for (const draft of drafts) {
    const window = draftToWindow(draft)
    if (window === null) return null
    windows.push(window)
  }
  return windows
}

export function allDays(): readonly number[] {
  return ALL_DAYS
}
