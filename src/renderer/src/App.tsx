import { useEffect, useState } from 'react'
import { he } from './i18n/he'
import { resolveAppVersion } from './appVersion'
import { AboutDialog } from './dialogs/AboutDialog'
import { MapEmptyState } from './map/MapEmptyState'
import { MapWorkspace } from './map/MapWorkspace'
import { useMapStore } from './stores/mapStore'
import { useProjectStore } from './stores/projectStore'
import { Bdi } from './ui/Bdi'

function App(): React.JSX.Element {
  const project = useProjectStore((state) => state.project)
  const loadState = useProjectStore((state) => state.loadState)
  const error = useProjectStore((state) => state.error)
  const location = useProjectStore((state) => state.location)
  const activeNodeId = useMapStore((state) => state.activeNodeId)
  const invalidMapNodes = useProjectStore((state) => state.invalidMapNodes)
  const [aboutOpen, setAboutOpen] = useState(false)

  useEffect(() => {
    void useProjectStore.getState().load()
  }, [])

  useEffect(() => {
    const unsubscribe = window.shelterApi.onAppClosing(() => {
      void useProjectStore
        .getState()
        .saveNow()
        .catch((reason: unknown) => {
          console.error('[app] closing save failed:', reason)
        })
    })
    return unsubscribe
  }, [])

  const devNotes: string[] = []
  if (import.meta.env.DEV) {
    if (location !== null) {
      devNotes.push(`data: ${location.path} · isFallback=${location.isFallback}`)
    }
    if (project !== null && project.mapNodes.length > 0) {
      const storedActiveValid =
        project.activeMapNodeId !== null &&
        project.mapNodes.some((node) => node.id === project.activeMapNodeId)
      if (!storedActiveValid) {
        devNotes.push(`activeMapNodeId missing/invalid; fallback=${activeNodeId ?? 'none'}`)
      }
    }
  }

  let content: React.JSX.Element
  if (loadState === 'idle' || loadState === 'loading') {
    content = <div className="app-status">{he.app.loading}</div>
  } else if (loadState === 'error') {
    content = (
      <div className="app-status app-status-error">
        <p>{he.app.loadError}</p>
        {error !== undefined ? (
          <p className="app-error-detail">
            <Bdi>{error}</Bdi>
          </p>
        ) : null}
        <button
          type="button"
          className="map-button"
          onClick={() => {
            void useProjectStore.getState().load()
          }}
        >
          {he.app.retry}
        </button>
      </div>
    )
  } else if (project === null || (project.mapNodes.length === 0 && invalidMapNodes.length === 0)) {
    content = <MapEmptyState onOpenAbout={() => setAboutOpen(true)} />
  } else {
    content = <MapWorkspace onOpenAbout={() => setAboutOpen(true)} />
  }

  return (
    <div className="app-root">
      {content}
      <AboutDialog
        open={aboutOpen}
        version={resolveAppVersion()}
        onClose={() => setAboutOpen(false)}
      />
      {import.meta.env.DEV && devNotes.length > 0 ? (
        <div className="dev-corner" dir="ltr">
          {devNotes.map((note) => (
            <div key={note}>{note}</div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export default App
