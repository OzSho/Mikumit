import { useState } from 'react'
import { peakConcurrency } from '../../../shared/domain/time'
import type { ProjectData, Group } from '../../../shared/domain/types'
import { AssignmentDialog, type AssignmentDialogTarget } from '../forms/AssignmentDialog'
import { ConfirmDialog } from '../forms/ConfirmDialog'
import { GroupFormDialog } from '../forms/GroupFormDialog'
import { he } from '../i18n/he'
import type { ReportType } from '../reports/reportUi'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'
import { Bdi, BidiTemplate } from '../ui/Bdi'
import { formatBidiTemplate } from '../ui/bidi'
import { formatDecimal, formatMinuteOfDay, formatTimeWindows } from './format'

export interface GroupDetailPanelProps {
  project: ProjectData
  group: Group
  onOpenReport: (reportType: ReportType, entityId: string) => void
}

function shelterLabel(project: ProjectData, shelterId: string): string | null {
  const shelter = project.shelters.find((candidate) => candidate.id === shelterId)
  if (shelter === undefined) return null
  if (shelter.label !== undefined && shelter.label.trim() !== '') return shelter.label
  const type = project.shelterTypes.find((candidate) => candidate.id === shelter.typeId)
  return type?.name ?? null
}

export function GroupDetailPanel({
  project,
  group,
  onOpenReport
}: GroupDetailPanelProps): React.JSX.Element {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [assignmentDialog, setAssignmentDialog] = useState<AssignmentDialogTarget | null>(null)
  const appMode = useMapStore((state) => state.appMode)
  const isEdit = appMode === 'edit'

  const groupAssignments = project.assignments.filter(
    (assignment) => assignment.groupId === group.id
  )
  const { peakPeople, peakAtMinute } = peakConcurrency(groupAssignments)
  const remainder = Math.max(0, group.headcount - peakPeople)
  const sumAssigned = groupAssignments.reduce((total, assignment) => {
    const count = Number.isFinite(assignment.count) && assignment.count > 0 ? assignment.count : 0
    return total + count
  }, 0)
  const node = project.mapNodes.find((candidate) => candidate.id === group.location.mapNodeId)

  const handleDelete = (): void => {
    useProjectStore.getState().replaceProject((current) => {
      if (!current.groups.some((candidate) => candidate.id === group.id)) return current
      return {
        ...current,
        groups: current.groups.filter((candidate) => candidate.id !== group.id),
        assignments: current.assignments.filter((assignment) => assignment.groupId !== group.id)
      }
    })
    const mapState = useMapStore.getState()
    if (mapState.selectedEntity?.kind === 'group' && mapState.selectedEntity.id === group.id) {
      mapState.setSelectedEntity(null)
    }
    setDeleteOpen(false)
  }

  const handleDeleteAssignment = (assignmentId: string): void => {
    useProjectStore.getState().replaceProject((current) => {
      if (!current.assignments.some((assignment) => assignment.id === assignmentId)) {
        return current
      }
      return {
        ...current,
        assignments: current.assignments.filter((assignment) => assignment.id !== assignmentId)
      }
    })
  }

  return (
    <aside className="detail-panel" aria-label={he.details.title}>
      <h2 className="detail-title">{group.label}</h2>

      <dl className="detail-grid">
        <dt>{he.details.label}</dt>
        <dd>{group.label}</dd>
        <dt>{he.forms.group.headcount}</dt>
        <dd>
          <Bdi>{group.headcount}</Bdi>
        </dd>
        <dt>{he.groupDetail.mapNode}</dt>
        <dd>{node?.name ?? he.details.notSet}</dd>
        <dt>{he.groupDetail.location}</dt>
        <dd>
          <Bdi>{`${formatDecimal(group.location.position.x, 3)}, ${formatDecimal(group.location.position.y, 3)}`}</Bdi>{' '}
          {he.units.meters}
        </dd>
      </dl>

      <section className="detail-section group-peak">
        <div className="group-peak-row">
          <span>{he.groupDetail.peakLabel}</span>
          <strong>
            <Bdi>{`${peakPeople} / ${group.headcount}`}</Bdi>
          </strong>
        </div>
        <div className="group-peak-row">
          <span>{he.groupDetail.remainderLabel}</span>
          <strong>
            <Bdi>{remainder}</Bdi>
          </strong>
        </div>
        <div className="group-peak-row group-peak-secondary">
          <span>{he.groupDetail.sumLabel}</span>
          <span>
            <Bdi>{sumAssigned}</Bdi>
          </span>
        </div>
        {peakPeople > 0 ? (
          <p className="form-hint">
            {`${he.details.peak}: `}
            <Bdi>{formatMinuteOfDay(peakAtMinute)}</Bdi>
          </p>
        ) : null}
      </section>

      <section className="detail-section">
        <div className="detail-section-header">
          <h3 className="detail-section-title">{he.groupDetail.assignmentsTitle}</h3>
          {isEdit ? (
            <button
              type="button"
              className="map-button"
              onClick={() => setAssignmentDialog({ mode: 'group', groupId: group.id })}
            >
              {he.assignment.add}
            </button>
          ) : null}
        </div>
        {groupAssignments.length === 0 ? (
          <p className="detail-muted">{he.details.noAssignments}</p>
        ) : (
          <ul className="assignment-list">
            {groupAssignments.map((assignment) => {
              const label = shelterLabel(project, assignment.shelterId)
              return (
                <li key={assignment.id} className="assignment-row">
                  <span className="assignment-main">
                    <strong>{label ?? he.details.notSet}</strong>
                    <span>
                      <BidiTemplate
                        template={he.details.assignmentCount}
                        values={{ count: assignment.count }}
                      />
                    </span>
                  </span>
                  <span className="assignment-windows">
                    {formatTimeWindows(assignment.timeWindows)}
                  </span>
                  <div className="assignment-actions">
                    <button
                      type="button"
                      className="link-button"
                      disabled={label === null}
                      onClick={() => {
                        useMapStore.getState().setSelectedEntity({
                          kind: 'shelter',
                          id: assignment.shelterId
                        })
                      }}
                    >
                      {he.groupDetail.showShelter}
                    </button>
                    {isEdit ? (
                      <>
                        <button
                          type="button"
                          className="link-button"
                          onClick={() =>
                            setAssignmentDialog({
                              mode: 'group',
                              groupId: group.id,
                              assignment
                            })
                          }
                        >
                          {he.assignment.edit}
                        </button>
                        <button
                          type="button"
                          className="link-button link-button-danger"
                          onClick={() => handleDeleteAssignment(assignment.id)}
                        >
                          {he.assignment.delete}
                        </button>
                      </>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {group.notes !== undefined && group.notes.trim() !== '' ? (
        <section className="detail-section">
          <h3 className="detail-section-title">{he.details.noteTitle}</h3>
          <p className="detail-notes">{group.notes}</p>
        </section>
      ) : null}

      <div className="detail-actions">
        <button
          type="button"
          className="map-button"
          onClick={() => onOpenReport('group', group.id)}
        >
          {he.reports.button}
        </button>
        {isEdit ? (
          <>
            <button type="button" className="map-button" onClick={() => setEditOpen(true)}>
              {he.details.edit}
            </button>
            <button
              type="button"
              className="map-button map-button-danger"
              onClick={() => setDeleteOpen(true)}
            >
              {he.details.delete}
            </button>
          </>
        ) : null}
      </div>

      {editOpen ? (
        <GroupFormDialog group={group} open={editOpen} onClose={() => setEditOpen(false)} />
      ) : null}
      {assignmentDialog !== null ? (
        <AssignmentDialog
          open={assignmentDialog !== null}
          target={assignmentDialog}
          onClose={() => setAssignmentDialog(null)}
        />
      ) : null}
      <ConfirmDialog
        open={deleteOpen}
        title={he.groupDetail.deleteTitle}
        body={he.groupDetail.deleteBody}
        detail={formatBidiTemplate(he.groupDetail.deleteCount, {
          count: groupAssignments.length
        })}
        confirmLabel={he.details.confirmDelete}
        cancelLabel={he.details.cancel}
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </aside>
  )
}
