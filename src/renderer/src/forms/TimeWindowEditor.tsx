import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import TextField from '@mui/material/TextField'
import { he } from '../i18n/he'
import { parseTimeInput } from '../panels/format'
import { allDays, createDefaultWindowDraft, type WindowDraft } from './timeWindowDraft'

export interface TimeWindowEditorProps {
  drafts: readonly WindowDraft[]
  onChange: (drafts: WindowDraft[]) => void
}

const ALL_DAYS = allDays()

export function TimeWindowEditor({ drafts, onChange }: TimeWindowEditorProps): React.JSX.Element {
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
      {drafts.length === 0 ? <p className="modal-error">{he.assignment.invalidWindows}</p> : null}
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
                slotProps={{ htmlInput: { dir: 'ltr' } }}
              />
              <TextField
                label={he.assignment.end}
                type="time"
                value={draft.end}
                onChange={(event) => updateDraft(index, { end: event.target.value })}
                error={!timesValid}
                size="small"
                slotProps={{ htmlInput: { dir: 'ltr' } }}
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
