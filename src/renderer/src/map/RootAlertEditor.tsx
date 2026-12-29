import { useState } from 'react'
import type { ID, MapNode } from '../../../shared/domain/types'
import { applyAlertCascade } from '../../../shared/map/alertCascade'
import { he } from '../i18n/he'
import { shouldShowDefaultAlertEditor } from './alertEditorVisibility'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'

export interface RootAlertEditorProps {
  node: MapNode | null
  fallbackAlertSeconds: number
}

interface EditingState {
  nodeId: ID
  raw: string
}

export function RootAlertEditor({
  node,
  fallbackAlertSeconds
}: RootAlertEditorProps): React.JSX.Element | null {
  const [editing, setEditing] = useState<EditingState | null>(null)
  const appMode = useMapStore((state) => state.appMode)

  if (node === null || appMode === 'use') return null
  if (!shouldShowDefaultAlertEditor(node)) return null

  const storedValue = node.defaultAlertSeconds ?? fallbackAlertSeconds
  const activeEditing = editing !== null && editing.nodeId === node.id ? editing : null
  const raw = activeEditing !== null ? activeEditing.raw : String(storedValue)
  const trimmed = raw.trim()
  const parsed = Number(raw)
  const valid = trimmed !== '' && Number.isFinite(parsed) && parsed > 0
  const showError = activeEditing !== null && !valid

  const commit = (): void => {
    if (!valid) return
    if (parsed !== storedValue) {
      const nodeId = node.id
      useProjectStore
        .getState()
        .replaceProject((project) => applyAlertCascade(project, nodeId, parsed))
    }
    setEditing(null)
  }

  return (
    <div className="root-alert-editor">
      <label htmlFor="root-alert-seconds">{he.map.rootAlert.label}</label>
      <input
        id="root-alert-seconds"
        type="number"
        dir="ltr"
        min={1}
        step="any"
        value={raw}
        onChange={(event) => setEditing({ nodeId: node.id, raw: event.target.value })}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            commit()
          } else if (event.key === 'Escape') {
            event.preventDefault()
            setEditing(null)
          }
        }}
        aria-invalid={showError}
      />
      <span className="root-alert-suffix">{he.map.rootAlert.suffix}</span>
      {showError ? (
        <span className="root-alert-error" role="alert">
          {he.map.rootAlert.invalid}
        </span>
      ) : null}
    </div>
  )
}
