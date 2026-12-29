import { useState } from 'react'
import type { PickImageResult } from '../../../shared/data/mapsApi'
import { he } from '../i18n/he'
import { useProjectStore } from '../stores/projectStore'
import { Bdi } from '../ui/Bdi'
import { useMapStore } from '../stores/mapStore'
import { CreateVectorMapDialog } from '../dialogs/CreateVectorMapDialog'
import { ImportImageDialog } from './ImportImageDialog'
import { createRootMapNode, defaultNodeNameForDepth } from './mapNodeFactory'

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function MapEmptyState({ onOpenAbout }: { onOpenAbout?: () => void }): React.JSX.Element {
  const project = useProjectStore((state) => state.project)
  const [pick, setPick] = useState<PickImageResult | null>(null)
  const [createVectorOpen, setCreateVectorOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCreateRoot = (): void => {
    if (project === null || busy) return
    setError(null)
    void window.shelterApi
      .pickImage()
      .then((result) => {
        if (result !== null) setPick(result)
      })
      .catch((reason: unknown) => {
        setError(`${he.map.importImage.pickFailed}: ${describeError(reason)}`)
      })
  }

  const handleConfirm = (name: string): void => {
    if (pick === null || project === null || busy) return
    setBusy(true)
    setError(null)
    const fallbackAlertSeconds = project.settings.fallbackAlertSeconds
    void window.shelterApi
      .importImage(pick.tempPath)
      .then(({ src }) => {
        const rootNode = createRootMapNode({
          name,
          src,
          widthPx: pick.widthPx,
          heightPx: pick.heightPx,
          defaultAlertSeconds: fallbackAlertSeconds
        })
        useProjectStore.getState().replaceProject((current) => ({
          ...current,
          mapNodes: [...current.mapNodes, rootNode],
          activeMapNodeId: rootNode.id
        }))
        useMapStore.getState().clearViewportCache()
        useMapStore.getState().setActiveNode(rootNode.id)
        setPick(null)
        setBusy(false)
      })
      .catch((reason: unknown) => {
        setError(`${he.map.importImage.importFailed}: ${describeError(reason)}`)
        setBusy(false)
      })
  }

  return (
    <div className="map-empty">
      <p>{he.map.empty.message}</p>
      <div className="map-empty-actions">
        <button
          type="button"
          className="map-button map-button-primary"
          disabled={project === null}
          onClick={() => setCreateVectorOpen(true)}
        >
          {he.map.vectorMap.create}
        </button>
        <button
          type="button"
          className="map-button"
          disabled={project === null || busy}
          onClick={handleCreateRoot}
        >
          {he.map.empty.createRoot}
        </button>
      </div>
      <button type="button" className="map-button" onClick={() => onOpenAbout?.()}>
        {he.about.open}
      </button>
      {error !== null ? (
        <p className="modal-error">
          <Bdi>{error}</Bdi>
        </p>
      ) : null}
      {createVectorOpen ? (
        <CreateVectorMapDialog open onClose={() => setCreateVectorOpen(false)} />
      ) : null}
      {pick !== null ? (
        <ImportImageDialog
          pick={pick}
          defaultName={defaultNodeNameForDepth(0)}
          title={he.map.importImage.titleRoot}
          onConfirm={handleConfirm}
          onCancel={() => {
            setPick(null)
            setError(null)
          }}
          busy={busy}
          error={error}
        />
      ) : null}
    </div>
  )
}
