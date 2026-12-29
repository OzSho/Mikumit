import { useState } from 'react'
import { resolveShelterCapacity } from '../../../shared/domain/capacity'
import { shelterUtilization } from '../../../shared/domain/time'
import type { ProjectData, Shelter, ShelterUtilization } from '../../../shared/domain/types'
import { AssignmentDialog } from '../forms/AssignmentDialog'
import { ConfirmDialog } from '../forms/ConfirmDialog'
import { ShelterFormDialog } from '../forms/ShelterFormDialog'
import { he } from '../i18n/he'
import type { ReportType } from '../reports/reportUi'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'
import { Bdi, BidiTemplate } from '../ui/Bdi'
import { formatBidiTemplate } from '../ui/bidi'
import { formatDecimal, formatPercent, formatTimeWindows } from './format'

export interface ShelterDetailPanelProps {
  project: ProjectData
  shelter: Shelter
  onOpenReport: (reportType: ReportType, entityId: string) => void
}

function utilizationFor(shelter: Shelter, project: ProjectData): ShelterUtilization | null {
  const type = project.shelterTypes.find((candidate) => candidate.id === shelter.typeId)
  if (type === undefined) return null
  return shelterUtilization(shelter, project.assignments, type)
}

export function ShelterDetailPanel({
  project,
  shelter,
  onOpenReport
}: ShelterDetailPanelProps): React.JSX.Element {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const appMode = useMapStore((state) => state.appMode)
  const isEdit = appMode === 'edit'

  const type = project.shelterTypes.find((candidate) => candidate.id === shelter.typeId)
  const capacity =
    type !== undefined
      ? resolveShelterCapacity(shelter, type)
      : { areaM2: shelter.areaM2 ?? 0, capacityPeople: shelter.capacityPeople }
  const utilization = utilizationFor(shelter, project)
  const incoming = project.assignments.filter((assignment) => assignment.shelterId === shelter.id)
  const groupsById = new Map(project.groups.map((group) => [group.id, group]))
  const title = shelter.label ?? type?.name ?? he.details.shelterTitle
  const capacitySourceLabel =
    shelter.capacitySource === 'area' ? he.details.sourceArea : he.details.sourcePeople

  const handleDelete = (): void => {
    useProjectStore.getState().replaceProject((current) => {
      if (!current.shelters.some((candidate) => candidate.id === shelter.id)) return current
      return {
        ...current,
        shelters: current.shelters.filter((candidate) => candidate.id !== shelter.id),
        assignments: current.assignments.filter((assignment) => assignment.shelterId !== shelter.id)
      }
    })
    const mapState = useMapStore.getState()
    if (mapState.selectedEntity?.kind === 'shelter' && mapState.selectedEntity.id === shelter.id) {
      mapState.setSelectedEntity(null)
    }
    setDeleteOpen(false)
  }

  return (
    <aside className="detail-panel" aria-label={he.details.title}>
      <h2 className="detail-title">{title}</h2>

      <dl className="detail-grid">
        <dt>{he.details.type}</dt>
        <dd>{type?.name ?? he.details.unknownType}</dd>
        <dt>{he.details.area}</dt>
        <dd>
          <Bdi>{formatDecimal(capacity.areaM2, 3)}</Bdi> {he.units.squareMeters}
        </dd>
        <dt>{he.details.capacity}</dt>
        <dd>
          <Bdi>{capacity.capacityPeople}</Bdi> {he.units.people}
        </dd>
        <dt>{he.details.capacitySource}</dt>
        <dd>{capacitySourceLabel}</dd>
        <dt>{he.details.alertSeconds}</dt>
        <dd>
          <Bdi>{formatDecimal(shelter.alertSeconds, 3)}</Bdi> {he.units.seconds}
        </dd>
        <dt>{he.details.radius}</dt>
        <dd>
          <Bdi>{formatDecimal(shelter.radiusMeters, 3)}</Bdi> {he.units.meters}
        </dd>
        <dt>{he.details.constructionDate}</dt>
        <dd>
          <Bdi>{shelter.constructionDate ?? he.details.notSet}</Bdi>
        </dd>
        <dt>{he.details.lastInspectionDate}</dt>
        <dd>
          <Bdi>{shelter.lastInspectionDate ?? he.details.notSet}</Bdi>
        </dd>
        <dt>{he.details.position}</dt>
        <dd>
          <Bdi>{`${formatDecimal(shelter.position.x, 3)}, ${formatDecimal(shelter.position.y, 3)}`}</Bdi>
        </dd>
      </dl>

      <section className="detail-section">
        <h3 className="detail-section-title" id="shelter-utilization-title">
          {he.details.utilization}
        </h3>
        {utilization !== null ? (
          <>
            <div className="utilization-row">
              <span>
                {`${he.details.peak}: `}
                <Bdi>{`${utilization.assignedPeakPeople} / ${utilization.capacityPeople}`}</Bdi>
              </span>
              <span>
                <Bdi>{formatPercent(utilization.utilizationPercent)}</Bdi>
              </span>
            </div>
            <div
              className="utilization-bar"
              role="progressbar"
              aria-labelledby="shelter-utilization-title"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.min(100, Math.max(0, utilization.utilizationPercent))}
            >
              <div
                className={`utilization-fill${utilization.isOverCapacity ? ' utilization-fill-over' : ''}`}
                style={{ width: `${Math.min(100, Math.max(0, utilization.utilizationPercent))}%` }}
              />
            </div>
            {utilization.isOverCapacity ? (
              <div className="detail-warning" role="alert">
                {he.details.overCapacity}
              </div>
            ) : null}
          </>
        ) : (
          <p className="detail-muted">{he.details.unknownType}</p>
        )}
      </section>

      <section className="detail-section">
        <div className="detail-section-header">
          <h3 className="detail-section-title">{he.details.incomingAssignments}</h3>
          {isEdit ? (
            <button type="button" className="map-button" onClick={() => setAssignOpen(true)}>
              {he.assignment.add}
            </button>
          ) : null}
        </div>
        {incoming.length === 0 ? (
          <p className="detail-muted">{he.details.noAssignments}</p>
        ) : (
          <ul className="assignment-list">
            {incoming.map((assignment) => {
              const group = groupsById.get(assignment.groupId)
              return (
                <li key={assignment.id} className="assignment-row">
                  <span className="assignment-main">
                    <strong>{group?.label ?? he.details.unknownGroup}</strong>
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
                  <button
                    type="button"
                    className="link-button"
                    disabled={group === undefined}
                    onClick={() => {
                      useMapStore.getState().setSelectedEntity({
                        kind: 'group',
                        id: assignment.groupId
                      })
                    }}
                  >
                    {he.details.showGroup}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {shelter.notes !== undefined && shelter.notes.trim() !== '' ? (
        <section className="detail-section">
          <h3 className="detail-section-title">{he.details.noteTitle}</h3>
          <p className="detail-notes">{shelter.notes}</p>
        </section>
      ) : null}

      <div className="detail-actions">
        <button
          type="button"
          className="map-button"
          onClick={() => onOpenReport('shelter', shelter.id)}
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
        <ShelterFormDialog shelter={shelter} open={editOpen} onClose={() => setEditOpen(false)} />
      ) : null}
      {assignOpen ? (
        <AssignmentDialog
          open={assignOpen}
          target={{ mode: 'shelter', shelterId: shelter.id }}
          onClose={() => setAssignOpen(false)}
        />
      ) : null}
      <ConfirmDialog
        open={deleteOpen}
        title={he.details.deleteShelterTitle}
        body={he.details.deleteShelterBody}
        detail={formatBidiTemplate(he.details.deleteShelterCount, { count: incoming.length })}
        confirmLabel={he.details.confirmDelete}
        cancelLabel={he.details.cancel}
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </aside>
  )
}
