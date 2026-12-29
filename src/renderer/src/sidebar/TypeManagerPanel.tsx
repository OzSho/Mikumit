import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import type { ShelterType } from '../../../shared/domain/types'
import { countSheltersUsingType } from '../../../shared/map/shelterTypeUsage'
import { ConfirmDialog } from '../forms/ConfirmDialog'
import { ShelterTypeDialog } from '../forms/ShelterTypeDialog'
import { isCalibratedMapNode } from '../../../shared/map/aggregation'
import { he } from '../i18n/he'
import { formatDecimal } from '../panels/format'
import { Bdi } from '../ui/Bdi'
import { formatBidiTemplate } from '../ui/bidi'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'

export interface TypeManagerPanelProps {
  open: boolean
  onClose: () => void
}

export function TypeManagerPanel({
  open,
  onClose
}: TypeManagerPanelProps): React.JSX.Element | null {
  const project = useProjectStore((state) => state.project)
  const activeNodeId = useMapStore((state) => state.activeNodeId)
  const [editing, setEditing] = useState<{ type: ShelterType | null } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ShelterType | null>(null)
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null)

  if (project === null) return null

  const activeNode =
    activeNodeId !== null
      ? (project.mapNodes.find((node) => node.id === activeNodeId) ?? null)
      : null
  const calibrated = activeNode !== null && isCalibratedMapNode(activeNode)
  const canDrawCustomPolygon = activeNode !== null && calibrated
  const visibleTypes = project.shelterTypes.filter((type) => !type.hidden)

  const handleDeleteClick = (type: ShelterType): void => {
    const count = countSheltersUsingType(project, type.id)
    if (count > 0) {
      setDeleteTarget(null)
      setBlockedMessage(formatBidiTemplate(he.typeManager.inUse, { count }))
      return
    }
    setBlockedMessage(null)
    setDeleteTarget(type)
  }

  const handleConfirmDelete = (): void => {
    if (deleteTarget === null) return
    const typeId = deleteTarget.id
    useProjectStore.getState().replaceProject((current) => {
      if (!current.shelterTypes.some((type) => type.id === typeId)) return current
      return {
        ...current,
        shelterTypes: current.shelterTypes.filter((type) => type.id !== typeId)
      }
    })
    const mapState = useMapStore.getState()
    if (mapState.tool.kind === 'place-shelter' && mapState.tool.typeId === typeId) {
      mapState.setTool({ kind: 'pan' })
    }
    setDeleteTarget(null)
  }

  const closeAll = (): void => {
    setEditing(null)
    setDeleteTarget(null)
    setBlockedMessage(null)
    onClose()
  }

  return (
    <>
      <Dialog open={open} onClose={closeAll} dir="rtl" fullWidth maxWidth="sm">
        <DialogTitle>{he.typeManager.title}</DialogTitle>
        <DialogContent>
          {blockedMessage !== null ? (
            <Alert severity="error" className="form-alert">
              {blockedMessage}
            </Alert>
          ) : null}
          {!canDrawCustomPolygon ? (
            <p className="sidebar-hint">{he.palette.calibrateFirst}</p>
          ) : null}
          <div className="type-manager-list">
            {visibleTypes.map((type) => (
              <div key={type.id} className="type-manager-row">
                <span
                  className="type-manager-swatch"
                  style={{ backgroundColor: type.color }}
                  aria-hidden="true"
                />
                <div className="type-manager-info">
                  <strong>{type.name}</strong>
                  <span>
                    <Bdi>{formatDecimal(type.m2PerPerson, 3)}</Bdi> {he.typeManager.m2PerPerson} ·{' '}
                    {he.typeManager.defaultArea}:{' '}
                    <Bdi>
                      {type.defaultAreaM2 !== undefined
                        ? formatDecimal(type.defaultAreaM2, 3)
                        : '—'}
                    </Bdi>{' '}
                    {he.units.squareMeters}
                  </span>
                </div>
                <button type="button" className="map-button" onClick={() => setEditing({ type })}>
                  {he.typeManager.edit}
                </button>
                <button
                  type="button"
                  className="map-button map-button-danger"
                  onClick={() => handleDeleteClick(type)}
                >
                  {he.typeManager.delete}
                </button>
              </div>
            ))}
          </div>
        </DialogContent>
        <DialogActions>
          <Button
            variant="outlined"
            disabled={!canDrawCustomPolygon}
            title={!canDrawCustomPolygon ? he.palette.calibrateFirst : undefined}
            onClick={() => {
              if (!canDrawCustomPolygon) return
              useMapStore.getState().setTool({ kind: 'draw-shelter-polygon' })
              closeAll()
            }}
          >
            {he.typeManager.customPolygon}
          </Button>
          <Button variant="contained" onClick={() => setEditing({ type: null })}>
            {he.typeManager.add}
          </Button>
          <Button onClick={closeAll}>{he.typeManager.close}</Button>
        </DialogActions>
      </Dialog>

      {editing !== null ? (
        <ShelterTypeDialog
          open={editing !== null}
          type={editing.type}
          onClose={() => setEditing(null)}
        />
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        title={he.typeManager.deleteTitle}
        body={he.typeManager.deleteBody}
        detail={deleteTarget !== null ? deleteTarget.name : undefined}
        confirmLabel={he.typeManager.confirmDelete}
        cancelLabel={he.typeManager.cancel}
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  )
}
