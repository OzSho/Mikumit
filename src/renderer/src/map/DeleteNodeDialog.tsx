import { useEffect } from 'react'
import type { MapNode } from '../../../shared/domain/types'
import type { NodeReferenceCounts } from '../../../shared/map/treePaths'
import { he } from '../i18n/he'
import { Bdi, BidiTemplate } from '../ui/Bdi'
import { useModalFocus } from '../ui/useModalFocus'

export interface DeleteNodeDialogProps {
  node: MapNode
  references: NodeReferenceCounts
  onConfirm: () => void
  onCancel: () => void
}

function formatReferenceCounts(references: NodeReferenceCounts): React.JSX.Element {
  return (
    <BidiTemplate
      template={he.map.delete.referenceCounts}
      values={{
        nodes: references.nodes,
        shelters: references.shelters,
        groups: references.groups,
        zones: references.coverageZones,
        assignments: references.assignments
      }}
    />
  )
}

export function DeleteNodeDialog({
  node,
  references,
  onConfirm,
  onCancel
}: DeleteNodeDialogProps): React.JSX.Element {
  const dialogRef = useModalFocus<HTMLDivElement>()
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onCancel()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        ref={dialogRef}
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-node-dialog-title"
        tabIndex={-1}
      >
        <h2 id="delete-node-dialog-title">{he.map.delete.title}</h2>
        <p className="modal-body">
          {`${he.map.delete.body} (`}
          <Bdi>{node.name}</Bdi>
          {')'}
        </p>
        {references.total > 0 ? (
          <div className="modal-warning" role="alert">
            <strong>{he.map.delete.warningTitle}</strong>
            <p>{formatReferenceCounts(references)}</p>
            <p>{he.map.delete.warningProceed}</p>
          </div>
        ) : null}
        <div className="modal-actions">
          <button type="button" className="map-button" onClick={onCancel}>
            {he.map.delete.cancel}
          </button>
          <button type="button" className="map-button map-button-danger" onClick={onConfirm}>
            {he.map.delete.confirm}
          </button>
        </div>
      </div>
    </div>
  )
}
