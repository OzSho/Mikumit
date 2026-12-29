import { useState } from 'react'
import type { CoverageZone, ProjectData } from '../../../shared/domain/types'
import {
  collectUncoveredGroups,
  filterUncoveredGroupsInZone
} from '../../../shared/map/uncoveredPredicates'
import { zoneMetricsForNode } from '../../../shared/map/zoneAnalysis'
import { ConfirmDialog } from '../forms/ConfirmDialog'
import { NameDialog } from '../forms/NameDialog'
import { he } from '../i18n/he'
import type { ReportType } from '../reports/reportUi'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'
import { Bdi } from '../ui/Bdi'
import { formatPercent } from './format'

export interface ZoneDetailPanelProps {
  project: ProjectData
  zone: CoverageZone
  onOpenReport: (reportType: ReportType, entityId: string) => void
}

export function ZoneDetailPanel({
  project,
  zone,
  onOpenReport
}: ZoneDetailPanelProps): React.JSX.Element {
  const [renameOpen, setRenameOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const appMode = useMapStore((state) => state.appMode)
  const isEdit = appMode === 'edit'
  const metrics = zoneMetricsForNode(zone, project)
  const uncoveredGroups = filterUncoveredGroupsInZone(collectUncoveredGroups(project), zone)

  const handleRename = (name: string): void => {
    useProjectStore.getState().replaceProject((current) => {
      if (!current.coverageZones.some((candidate) => candidate.id === zone.id)) return current
      return {
        ...current,
        coverageZones: current.coverageZones.map((candidate) =>
          candidate.id === zone.id ? { ...candidate, name } : candidate
        )
      }
    })
    setRenameOpen(false)
  }

  const handleDelete = (): void => {
    useProjectStore.getState().replaceProject((current) => {
      if (!current.coverageZones.some((candidate) => candidate.id === zone.id)) return current
      return {
        ...current,
        coverageZones: current.coverageZones.filter((candidate) => candidate.id !== zone.id)
      }
    })
    const mapState = useMapStore.getState()
    if (mapState.selectedEntity?.kind === 'zone' && mapState.selectedEntity.id === zone.id) {
      mapState.setSelectedEntity(null)
    }
    if (mapState.uncoveredZoneFilterId === zone.id) {
      mapState.setUncoveredZoneFilter(null)
    }
    setDeleteOpen(false)
  }

  return (
    <aside className="detail-panel" aria-label={he.details.title}>
      <h2 className="detail-title">{zone.name}</h2>
      <dl className="detail-grid">
        <dt>{he.details.zoneTitle}</dt>
        <dd>{zone.name}</dd>
      </dl>

      <section className="detail-section">
        <h3 className="detail-section-title">{he.zoneDetail.metricsTitle}</h3>
        <dl className="detail-grid">
          <dt>{he.zoneDetail.demand}</dt>
          <dd>
            <Bdi>{metrics.demandPeople}</Bdi>
          </dd>
          <dt>{he.zoneDetail.covered}</dt>
          <dd>
            <Bdi>{metrics.coveredPeople}</Bdi>
          </dd>
          <dt>{he.zoneDetail.coveragePercent}</dt>
          <dd>
            <Bdi>{formatPercent(metrics.coveragePercent)}</Bdi>
          </dd>
          <dt>{he.zoneDetail.uncoveredCount}</dt>
          <dd>
            <Bdi>{uncoveredGroups.length}</Bdi>
          </dd>
        </dl>
        <button
          type="button"
          className="map-button"
          onClick={() => {
            useMapStore.getState().showUncoveredGroupsForZone(zone.id)
          }}
        >
          {he.zoneDetail.showUncovered}
        </button>
      </section>

      <div className="detail-actions">
        <button type="button" className="map-button" onClick={() => onOpenReport('zone', zone.id)}>
          {he.reports.button}
        </button>
        {isEdit ? (
          <>
            <button type="button" className="map-button" onClick={() => setRenameOpen(true)}>
              {he.zoneDetail.rename}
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
      {renameOpen ? (
        <NameDialog
          open={renameOpen}
          title={he.zoneDetail.renameTitle}
          label={he.zoneDetail.nameLabel}
          initialValue={zone.name}
          requiredMessage={he.common.requiredName}
          saveLabel={he.forms.common.save}
          cancelLabel={he.zoneDetail.cancel}
          onSave={handleRename}
          onCancel={() => setRenameOpen(false)}
        />
      ) : null}
      <ConfirmDialog
        open={deleteOpen}
        title={he.zoneDetail.deleteTitle}
        body={he.zoneDetail.deleteBody}
        detail={zone.name}
        confirmLabel={he.zoneDetail.confirmDelete}
        cancelLabel={he.zoneDetail.cancel}
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </aside>
  )
}
