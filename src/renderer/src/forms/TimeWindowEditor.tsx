import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import TextField from '@mui/material/TextField'
import type { TimeWindow } from '../../../shared/domain/types'
import {
  canonicalizeTimeWindow,
  validateTimeWindow
} from '../../../shared/map/assignmentWindows'
import { he } from '../i18n/he'
import { formatMinuteOfDay, parseTimeInput } from '../panels/format'

export interface WindowDraft {
  start: string
  end: string
  days: number[]
}

export interface TimeWindowEditorProps {
  drafts: readonly WindowDraft[]
  onChange: (drafts: WindowDraft[]) => void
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

export function TimeWindowEditor({
  drafts,
  onChange
}: TimeWindowEditorProps): React.JSX.Element {
  const updateDraft = (index: number, patch: Partial<WindowDraft>): void => {
    onChange(
      drafts.map((draft, candidateIndex) =>
        candidateIndex === index ? { ...draft, ...patch } : draft
      )
    )
  }

  const toggleDay = (index: number, day: number, checked: boolean): void => {
    const draft = drafts[index]
    const nextDays = checked
      ? [...draft.days, day]
      : draft.days.filter((candidate) => candidate !== day)
    updateDraft(index, { days: nextDays })
  }

  return (
    <div className="time-window-editor">
      <span className="form-section-title">{he.assignment.timeWindows}</span>
      {drafts.length === 0 ? (
        <p className="modal-error">{he.assignment.invalidWindows}</p>
      ) : null}
      {drafts.map((draft, index) => {
        const start = parseTimeInput(draft.start)
        const end = parseTimeInput(draft.end)
        const timesValid = start !== null && end !== null
        const fullDay = timesValid && start === end
        const wraps = timesValid && end < start
        return (
          <div key={index} className="time-window-row">
            <div className="time-window-time-row">
              <TextField
                label={he.assignment.start}
                type="time"
                value={draft.start}
                onChange={(event) => updateDraft(index, { start: event.target.value })}
                error={!timesValid}
                helperText={!timesValid ? he.assignment.invalidWindow : undefined}
                size="small"
              />
              <TextField
                label={he.assignment.end}
                type="time"
                value={draft.end}
                onChange={(event) => updateDraft(index, { end: event.target.value })}
                error={!timesValid}
                size="small"
              />
              <button
                type="button"
                className="map-button map-button-danger"
                onClick={() => onChange(drafts.filter((_, i) => i !== index))}
              >
                {he.assignment.deleteWindow}
              </button>
            </div>
            {fullDay ? <p className="form-hint">{he.assignment.fullDayWindow}</p> : null}
            {wraps ? <p className="form-hint">{he.assignment.wrapHint}</p> : null}
            <div className="time-window-days">
              {ALL_DAYS.map((day) => (
                <FormControlLabel
                  key={day}
                  className="time-window-day"
                  control={
                    <Checkbox
                      size="small"
                      checked={draft.days.includes(day)}
                      onChange={(event) => toggleDay(index, day, event.target.checked)}
                    />
                  }
                  label={he.days.short[day]}
                />
              ))}
            </div>
            {draft.days.length === 0 ? (
              <p className="modal-error">{he.assignment.invalidDays}</p>
            ) : null}
          </div>
        )
      })}
      <button
        type="button"
        className="map-button"
        onClick={() => onChange([...drafts, createDefaultWindowDraft()])}
      >
        {he.assignment.addWindow}
      </button>
    </div>
  )
}
