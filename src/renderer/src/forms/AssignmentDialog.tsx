import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import { distance } from '../../../shared/domain/geometry'
import type { Assignment, ID } from '../../../shared/domain/types'
import {
  checkProposedGroupPeak,
  checkProposedShelterUtilization,
  isSameAssignmentNode
} from '../../../shared/map/assignmentChecks'
import { he } from '../i18n/he'
import {
  formatAssignmentDistance,
  formatPeakBlockedMessage,
  formatShelterWarning
} from '../panels/format'
import { BidiTemplate } from '../ui/Bdi'
import { useProjectStore } from '../stores/projectStore'
import { TimeWindowEditor } from './TimeWindowEditor'
import {
  createDefaultWindowDraft,
  draftWindowFromPersisted,
  draftsToWindows,
  type WindowDraft
} from './timeWindowDraft'
import { isPositiveInteger, parseFiniteNumber } from './validation'

export type AssignmentDialogTarget =
  { mode: 'group'; groupId: ID; assignment?: Assignment } | { mode: 'shelter'; shelterId: ID }

export interface AssignmentDialogProps {
  open: boolean
  target: AssignmentDialogTarget
  onClose: () => void
}

export function AssignmentDialog({
  open,
  target,
  onClose
}: AssignmentDialogProps): React.JSX.Element | null {
  const project = useProjectStore((state) => state.project)
  const existingAssignment = target.mode === 'group' ? target.assignment : undefined

  const [groupId, setGroupId] = useState(() => (target.mode === 'group' ? target.groupId : ''))
  const [shelterId, setShelterId] = useState(() => {
    if (target.mode === 'shelter') return target.shelterId
    return existingAssignment?.shelterId ?? ''
  })
  const [count, setCount] = useState(() => {
    if (existingAssignment !== undefined) return String(existingAssignment.count)
    if (target.mode === 'group') {
      const group = project?.groups.find((candidate) => candidate.id === target.groupId)
      return group !== undefined ? String(group.headcount) : '1'
    }
    return '1'
  })
  const [drafts, setDrafts] = useState<WindowDraft[]>(() => {
    if (existingAssignment === undefined) return [createDefaultWindowDraft()]
    return existingAssignment.timeWindows.map(draftWindowFromPersisted)
  })

  if (project === null) return null

  const fixedGroup =
    target.mode === 'group'
      ? (project.groups.find((group) => group.id === target.groupId) ?? null)
      : null
  const fixedShelter =
    target.mode === 'shelter'
      ? (project.shelters.find((shelter) => shelter.id === target.shelterId) ?? null)
      : null
  const selectedGroup =
    target.mode === 'group'
      ? fixedGroup
      : (project.groups.find((group) => group.id === groupId) ?? null)
  const selectedShelter =
    target.mode === 'shelter'
      ? fixedShelter
      : (project.shelters.find((shelter) => shelter.id === shelterId) ?? null)

  const referenceNodeId =
    target.mode === 'group'
      ? (fixedGroup?.location.mapNodeId ?? null)
      : (fixedShelter?.mapNodeId ?? null)
  const shelterOptions =
    referenceNodeId !== null
      ? project.shelters.filter((shelter) => shelter.mapNodeId === referenceNodeId)
      : []
  const groupOptions =
    referenceNodeId !== null
      ? project.groups.filter((group) => group.location.mapNodeId === referenceNodeId)
      : []

  const countValue = parseFiniteNumber(count)
  const groupError = selectedGroup === null ? he.assignment.invalidGroup : undefined
  const shelterError = selectedShelter === null ? he.assignment.invalidShelter : undefined
  const countError = !isPositiveInteger(countValue)
    ? he.assignment.invalidCount
    : selectedGroup !== null && countValue > selectedGroup.headcount
      ? he.assignment.countTooHigh
      : undefined
  const windows = draftsToWindows(drafts)
  const windowsError = windows === null ? he.assignment.invalidWindows : undefined
  const crossNode =
    selectedGroup !== null &&
    selectedShelter !== null &&
    !isSameAssignmentNode(selectedGroup, selectedShelter)

  const now = new Date().toISOString()
  const canBuildCandidate =
    selectedGroup !== null &&
    selectedShelter !== null &&
    isPositiveInteger(countValue) &&
    windows !== null &&
    !crossNode
  const candidate: Assignment | null = canBuildCandidate
    ? {
        id: existingAssignment?.id ?? '__draft-assignment__',
        groupId: selectedGroup.id,
        shelterId: selectedShelter.id,
        count: countValue,
        timeWindows: windows,
        notes: existingAssignment?.notes,
        createdAt: existingAssignment?.createdAt ?? now,
        updatedAt: now
      }
    : null

  const peakCheck =
    candidate !== null && selectedGroup !== null
      ? checkProposedGroupPeak(selectedGroup, project.assignments, candidate)
      : null
  const peakBlocked = peakCheck?.blocked === true

  const selectedShelterType =
    selectedShelter !== null
      ? (project.shelterTypes.find((type) => type.id === selectedShelter.typeId) ?? null)
      : null
  const shelterPreview =
    candidate !== null && selectedShelter !== null && selectedShelterType !== null
      ? checkProposedShelterUtilization(
          selectedShelter,
          selectedShelterType,
          project.assignments,
          candidate
        )
      : null

  const sameNode =
    selectedGroup !== null &&
    selectedShelter !== null &&
    isSameAssignmentNode(selectedGroup, selectedShelter)
  const distanceMeters =
    sameNode && selectedGroup !== null && selectedShelter !== null
      ? distance(selectedGroup.location.position, selectedShelter.position)
      : null
  const outsideRadius =
    distanceMeters !== null &&
    selectedShelter !== null &&
    distanceMeters > selectedShelter.radiusMeters

  const valid =
    groupError === undefined &&
    shelterError === undefined &&
    countError === undefined &&
    windowsError === undefined &&
    !crossNode &&
    !peakBlocked

  const handleSave = (): void => {
    if (
      selectedGroup === null ||
      selectedShelter === null ||
      !isPositiveInteger(countValue) ||
      windows === null
    ) {
      return
    }
    if (!isSameAssignmentNode(selectedGroup, selectedShelter)) {
      console.error('[assignment] cross-node assignment blocked', {
        groupId: selectedGroup.id,
        shelterId: selectedShelter.id
      })
      return
    }
    if (peakBlocked) return

    const savedAt = new Date().toISOString()
    const updated: Assignment =
      existingAssignment !== undefined
        ? {
            ...existingAssignment,
            groupId: selectedGroup.id,
            shelterId: selectedShelter.id,
            count: countValue,
            timeWindows: windows,
            updatedAt: savedAt
          }
        : {
            id: crypto.randomUUID(),
            groupId: selectedGroup.id,
            shelterId: selectedShelter.id,
            count: countValue,
            timeWindows: windows,
            createdAt: savedAt,
            updatedAt: savedAt
          }

    useProjectStore.getState().replaceProject((current) => {
      if (existingAssignment !== undefined) {
        if (!current.assignments.some((assignment) => assignment.id === existingAssignment.id)) {
          return current
        }
        return {
          ...current,
          assignments: current.assignments.map((assignment) =>
            assignment.id === existingAssignment.id ? updated : assignment
          )
        }
      }
      return {
        ...current,
        assignments: [...current.assignments, updated]
      }
    })
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} dir="rtl" fullWidth maxWidth="md">
      <DialogTitle>
        {existingAssignment !== undefined ? he.assignment.titleEdit : he.assignment.titleAdd}
      </DialogTitle>
      <DialogContent>
        <div className="form-grid">
          {target.mode === 'group' ? (
            <TextField
              label={he.assignment.group}
              value={selectedGroup?.label ?? ''}
              disabled
              size="small"
              fullWidth
            />
          ) : (
            <TextField
              select
              label={he.assignment.group}
              value={groupId}
              onChange={(event) => setGroupId(event.target.value)}
              error={groupError !== undefined}
              helperText={groupError}
              size="small"
              fullWidth
            >
              <MenuItem value="" disabled>
                {he.assignment.selectGroup}
              </MenuItem>
              {groupOptions.map((group) => (
                <MenuItem key={group.id} value={group.id}>
                  {group.label}
                </MenuItem>
              ))}
            </TextField>
          )}

          {target.mode === 'shelter' ? (
            <TextField
              label={he.assignment.shelter}
              value={selectedShelter?.label ?? ''}
              disabled
              size="small"
              fullWidth
            />
          ) : (
            <TextField
              select
              label={he.assignment.shelter}
              value={shelterId}
              onChange={(event) => setShelterId(event.target.value)}
              error={shelterError !== undefined}
              helperText={shelterError}
              size="small"
              fullWidth
            >
              <MenuItem value="" disabled>
                {he.assignment.selectShelter}
              </MenuItem>
              {shelterOptions.map((shelter) => (
                <MenuItem key={shelter.id} value={shelter.id}>
                  {shelter.label ?? shelter.id}
                </MenuItem>
              ))}
            </TextField>
          )}

          <TextField
            label={he.assignment.count}
            type="number"
            value={count}
            onChange={(event) => setCount(event.target.value)}
            error={countError !== undefined}
            helperText={countError}
            size="small"
            fullWidth
          />

          <div className="form-full-row">
            <TimeWindowEditor drafts={drafts} onChange={setDrafts} />
            {windowsError !== undefined ? <p className="modal-error">{windowsError}</p> : null}
          </div>
        </div>

        {crossNode ? (
          <Alert severity="error" className="form-alert">
            {he.assignment.crossNode}
          </Alert>
        ) : null}

        {selectedGroup !== null && peakCheck !== null ? (
          <p className="form-hint">
            <BidiTemplate
              template={he.assignment.liveRemainder}
              values={{ count: Math.max(0, selectedGroup.headcount - peakCheck.peakPeople) }}
            />
          </p>
        ) : null}

        {selectedShelter !== null && shelterPreview !== null ? (
          <p className="form-hint">
            <BidiTemplate
              template={he.assignment.liveShelterFree}
              values={{
                count: shelterPreview.capacityPeople - shelterPreview.assignedPeakPeople
              }}
            />
          </p>
        ) : null}

        {distanceMeters !== null && selectedShelter !== null ? (
          <div className="assignment-preview">
            <p className="form-hint">
              {formatAssignmentDistance(distanceMeters, selectedShelter.radiusMeters)}
            </p>
            {outsideRadius ? (
              <Alert severity="warning" className="form-alert">
                {he.assignment.outsideRadius}
              </Alert>
            ) : null}
          </div>
        ) : null}

        {shelterPreview?.isOverCapacity === true ? (
          <Alert severity="warning" className="form-alert">
            {formatShelterWarning(shelterPreview.assignedPeakPeople, shelterPreview.capacityPeople)}
          </Alert>
        ) : null}

        {peakBlocked && peakCheck !== null && selectedGroup !== null ? (
          <Alert severity="error" className="form-alert">
            {formatPeakBlockedMessage(
              peakCheck.peakPeople,
              peakCheck.peakAtMinute,
              selectedGroup.headcount
            )}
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
