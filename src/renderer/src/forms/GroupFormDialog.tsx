import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import type { Group, ID, Point2D } from '../../../shared/domain/types'
import { checkGroupPeakForHeadcount } from '../../../shared/map/assignmentChecks'
import { he } from '../i18n/he'
import { formatDecimal, formatPeakBlockedMessage } from '../panels/format'
import { useProjectStore } from '../stores/projectStore'
import { isPositiveInteger, parseFiniteNumber } from './validation'

export interface GroupFormDialogInitial {
  mapNodeId: ID
  label: string
  headcount: number
  position: Point2D
}

export interface GroupFormDialogProps {
  open: boolean
  onClose: () => void
  group?: Group
  initial?: GroupFormDialogInitial
}

interface GroupFormValues {
  label: string
  headcount: string
  positionX: string
  positionY: string
  notes: string
}

function initialValuesFor(group: Group): GroupFormValues {
  return {
    label: group.label,
    headcount: String(group.headcount),
    positionX: formatDecimal(group.location.position.x, 3),
    positionY: formatDecimal(group.location.position.y, 3),
    notes: group.notes ?? ''
  }
}

function initialValuesForCreate(initial: GroupFormDialogInitial): GroupFormValues {
  return {
    label: initial.label,
    headcount: String(initial.headcount),
    positionX: formatDecimal(initial.position.x, 3),
    positionY: formatDecimal(initial.position.y, 3),
    notes: ''
  }
}

function resolveInitialValues(
  group: Group | undefined,
  initial: GroupFormDialogInitial | undefined
): GroupFormValues {
  if (group !== undefined) return initialValuesFor(group)
  if (initial !== undefined) return initialValuesForCreate(initial)
  return { label: '', headcount: '1', positionX: '0', positionY: '0', notes: '' }
}

export function GroupFormDialog({
  open,
  onClose,
  group,
  initial
}: GroupFormDialogProps): React.JSX.Element | null {
  const project = useProjectStore((state) => state.project)
  const [values, setValues] = useState<GroupFormValues>(() =>
    resolveInitialValues(group, initial)
  )

  if (project === null) return null

  const update = (patch: Partial<GroupFormValues>): void => {
    setValues((current) => ({ ...current, ...patch }))
  }

  const headcount = parseFiniteNumber(values.headcount)
  const positionX = parseFiniteNumber(values.positionX)
  const positionY = parseFiniteNumber(values.positionY)

  const labelError = values.label.trim() === '' ? he.forms.group.invalidLabel : undefined
  const headcountError = !isPositiveInteger(headcount)
    ? he.forms.group.invalidHeadcount
    : undefined
  const positionXError = positionX === null ? he.forms.group.invalidPosition : undefined
  const positionYError = positionY === null ? he.forms.group.invalidPosition : undefined

  const peakCheck =
    group !== undefined && isPositiveInteger(headcount) && project !== null
      ? checkGroupPeakForHeadcount(group.id, headcount, project.assignments)
      : null
  const peakBlocked = peakCheck?.blocked === true

  const valid =
    labelError === undefined &&
    headcountError === undefined &&
    positionXError === undefined &&
    positionYError === undefined &&
    !peakBlocked

  const handleSave = (): void => {
    if (
      !valid ||
      positionX === null ||
      positionY === null ||
      !isPositiveInteger(headcount)
    ) {
      return
    }

    if (group !== undefined) {
      const updated: Group = {
        ...group,
        label: values.label.trim(),
        headcount,
        location: {
          ...group.location,
          position: { x: positionX, y: positionY }
        },
        notes: values.notes.trim() || undefined,
        updatedAt: new Date().toISOString()
      }

      useProjectStore.getState().replaceProject((current) => {
        if (!current.groups.some((candidate) => candidate.id === group.id)) return current
        return {
          ...current,
          groups: current.groups.map((candidate) =>
            candidate.id === group.id ? updated : candidate
          )
        }
      })
    } else if (initial !== undefined) {
      const now = new Date().toISOString()
      const created: Group = {
        id: crypto.randomUUID(),
        label: values.label.trim(),
        headcount,
        location: {
          mapNodeId: initial.mapNodeId,
          position: { x: positionX, y: positionY }
        },
        notes: values.notes.trim() || undefined,
        createdAt: now,
        updatedAt: now
      }
      useProjectStore.getState().replaceProject((current) => {
        if (!current.mapNodes.some((node) => node.id === initial.mapNodeId)) return current
        return {
          ...current,
          groups: [...current.groups, created]
        }
      })
    }

    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {group !== undefined ? he.forms.group.title : he.forms.group.titleAdd}
      </DialogTitle>
      <DialogContent>
        <div className="form-grid">
          <TextField
            label={he.forms.group.label}
            value={values.label}
            onChange={(event) => update({ label: event.target.value })}
            error={labelError !== undefined}
            helperText={labelError}
            size="small"
            fullWidth
            className="form-full-row"
          />
          <TextField
            label={he.forms.group.headcount}
            type="number"
            value={values.headcount}
            onChange={(event) => update({ headcount: event.target.value })}
            error={headcountError !== undefined || peakBlocked}
            helperText={headcountError}
            size="small"
            fullWidth
          />
          <div />
          <TextField
            label={he.forms.group.positionX}
            type="number"
            value={values.positionX}
            onChange={(event) => update({ positionX: event.target.value })}
            error={positionXError !== undefined}
            helperText={positionXError}
            size="small"
            fullWidth
          />
          <TextField
            label={he.forms.group.positionY}
            type="number"
            value={values.positionY}
            onChange={(event) => update({ positionY: event.target.value })}
            error={positionYError !== undefined}
            helperText={positionYError}
            size="small"
            fullWidth
          />
          <TextField
            label={he.forms.group.notes}
            value={values.notes}
            onChange={(event) => update({ notes: event.target.value })}
            multiline
            minRows={2}
            size="small"
            fullWidth
            className="form-full-row"
          />
        </div>
        {peakBlocked && peakCheck !== null && isPositiveInteger(headcount) ? (
          <Alert severity="error" className="form-alert">
            {formatPeakBlockedMessage(peakCheck.peakPeople, peakCheck.peakAtMinute, headcount)}
          </Alert>
        ) : null}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{he.forms.common.cancel}</Button>
        <Button variant="contained" disabled={!valid} onClick={handleSave}>
          {he.forms.common.save}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
