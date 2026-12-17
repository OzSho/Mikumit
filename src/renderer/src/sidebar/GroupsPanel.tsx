import { useState } from 'react'
import { screenToLocal } from '../../../shared/map/fitViewport'
import { nextGroupNumber } from '../../../shared/map/placement'
import { GroupFormDialog } from '../forms/GroupFormDialog'
import { he } from '../i18n/he'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'

export function GroupsPanel(): React.JSX.Element | null {
  const project = useProjectStore((state) => state.project)
  const activeNodeId = useMapStore((state) => state.activeNodeId)
  const appMode = useMapStore((state) => state.appMode)
  const viewport = useMapStore((state) => state.viewport)
  const paneSize = useMapStore((state) => state.paneSize)
  const setSelectedEntity = useMapStore((state) => state.setSelectedEntity)
  const [createOpen, setCreateOpen] = useState(false)

  if (project === null) return null

  const isEdit = appMode === 'edit'
  const activeNode =
    activeNodeId !== null
      ? (project.mapNodes.find((node) => node.id === activeNodeId) ?? null)
      : null
  const pixelsPerMeter = activeNode?.calibration.pixelsPerMeter ?? 0
  const calibrated = Number.isFinite(pixelsPerMeter) && pixelsPerMeter > 0
  const canAdd = isEdit && activeNode !== null && calibrated
  const defaultPosition =
    activeNode !== null && calibrated && paneSize.width > 0 && paneSize.height > 0
      ? screenToLocal(
          { x: paneSize.width / 2, y: paneSize.height / 2 },
          viewport,
          paneSize
        )
      : { x: 0, y: 0 }
  const defaultLabel = `${he.map.defaults.groupPrefix} ${nextGroupNumber(
    project.groups,
    he.map.defaults.groupPrefix
  )}`

  return (
    <section className="sidebar-section groups-panel" aria-label={he.groupsPanel.title}>
      <h2 className="sidebar-title">{he.groupsPanel.title}</h2>
      {isEdit ? (
        <>
          <button
            type="button"
            className="map-button"
            disabled={!canAdd}
            title={
              activeNode !== null && !calibrated
                ? he.map.placement.calibrateFirst
                : undefined
            }
            onClick={() => {
              if (canAdd) setCreateOpen(true)
            }}
          >
            {he.groupsPanel.add}
          </button>
          {activeNode !== null && !calibrated ? (
            <p className="sidebar-hint">{he.map.placement.calibrateFirst}</p>
          ) : null}
        </>
      ) : null}
      {project.groups.length === 0 ? (
        <p className="detail-muted">{he.groupsPanel.empty}</p>
      ) : (
        <div className="group-list">
          {project.groups.map((group) => (
            <button
              key={group.id}
              type="button"
              className="group-row"
              onClick={() => setSelectedEntity({ kind: 'group', id: group.id })}
            >
              <span className="group-row-label">{group.label}</span>
              <span className="group-row-headcount">{group.headcount}</span>
            </button>
          ))}
        </div>
      )}
      {createOpen && activeNode !== null ? (
        <GroupFormDialog
          key={activeNode.id}
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          initial={{
            mapNodeId: activeNode.id,
            label: defaultLabel,
            headcount: 1,
            position: defaultPosition
          }}
        />
      ) : null}
    </section>
  )
}
