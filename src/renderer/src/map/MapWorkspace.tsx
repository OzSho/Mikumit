import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'
import type { PickImageResult } from '../../../shared/data/mapsApi'
import type { ID, MapNode, Point2D } from '../../../shared/domain/types'
import { deleteMapNodeSubtree } from '../../../shared/map/deleteMapNode'
import { canAddChild } from '../../../shared/map/treePaths'
import { he } from '../i18n/he'
import { useModalFocus } from '../ui/useModalFocus'
import { Bdi, BidiTemplate } from '../ui/Bdi'
import { ImportErrorDialog } from '../import/ImportErrorDialog'
import { ImportPreviewDialog } from '../import/ImportPreviewDialog'
import {
  formatImportSnackbar,
  type ImportApplySummary,
  type ImportSource
} from '../import/importUi'
import { ReportPreviewDialog } from '../reports/ReportPreviewDialog'
import {
  formatErrorSnackbar,
  formatExportProjectFolderError,
  formatExportProjectFolderSnackbar,
  formatSavedSnackbar,
  type ReportTarget,
  type ReportType
} from '../reports/reportUi'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'
import { CreateVectorMapDialog } from '../dialogs/CreateVectorMapDialog'
import { ImportImageDialog } from './ImportImageDialog'
import { MapBreadcrumb } from './MapBreadcrumb'
import { MapPane } from './MapPane'
import {
  createChildMapNode,
  createRootMapNode,
  defaultNodeNameForDepth,
  type PendingChildPlacement
} from './mapNodeFactory'
import { RootAlertEditor } from './RootAlertEditor'
import { TreePanel } from './TreePanel'
import { useUndoRedoShortcuts } from './useUndoRedoShortcuts'
import { DetailPanel } from '../panels/DetailPanel'
import { ActionsSection } from '../sidebar/ActionsSection'
import { GroupsPanel } from '../sidebar/GroupsPanel'
import { LayerToggles } from '../sidebar/LayerToggles'
import { SearchBox } from '../sidebar/SearchBox'
import { TypesPalette } from '../sidebar/TypesPalette'
import { UncoveredGroupsPanel } from '../sidebar/UncoveredGroupsPanel'

type ImportDraft =
  | { kind: 'child'; parent: MapNode; pick: PickImageResult }
  | { kind: 'root'; pick: PickImageResult }

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function MapWorkspace({
  onOpenAbout
}: {
  onOpenAbout?: () => void
} = {}): React.JSX.Element {
  const project = useProjectStore((state) => state.project)
  const activeNodeId = useMapStore((state) => state.activeNodeId)
  const appMode = useMapStore((state) => state.appMode)
  const invalidMapNodes = useProjectStore((state) => state.invalidMapNodes)
  const invalidNodesNoticePending = useProjectStore((state) => state.invalidNodesNoticePending)
  const dismissInvalidNodesNotice = useProjectStore((state) => state.dismissInvalidNodesNotice)
  const invalidNoticeRef = useModalFocus<HTMLDivElement>(
    invalidNodesNoticePending && invalidMapNodes.length > 0,
    { onEscape: dismissInvalidNodesNotice }
  )

  const [pendingChild, setPendingChild] = useState<PendingChildPlacement | null>(null)
  const [importDraft, setImportDraft] = useState<ImportDraft | null>(null)
  const [createVectorOpen, setCreateVectorOpen] = useState(false)
  const [vectorCropParentId, setVectorCropParentId] = useState<ID | null>(null)
  const [importBusy, setImportBusy] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)
  const [flowError, setFlowError] = useState<string | null>(null)
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null)
  const [reportSnackbar, setReportSnackbar] = useState<{
    severity: 'success' | 'error'
    message: string
  } | null>(null)
  const [importSource, setImportSource] = useState<ImportSource | null>(null)
  const [importErrors, setImportErrors] = useState<string[] | null>(null)
  const [importSnackbar, setImportSnackbar] = useState<string | null>(null)
  const [exportFolderSnackbar, setExportFolderSnackbar] = useState<{
    severity: 'success' | 'error'
    message: string
  } | null>(null)

  const handleOpenReport = (reportType: ReportType, entityId: ID): void => {
    setReportTarget({ reportType, entityId })
  }

  const handleExportProjectFolder = (): void => {
    const current = useProjectStore.getState().project
    if (current === null) return
    void window.shelterApi
      .exportProjectFolder({ data: current })
      .then((result) => {
        const snackbar = formatExportProjectFolderSnackbar(result)
        if (snackbar !== null) setExportFolderSnackbar(snackbar)
      })
      .catch((reason: unknown) => {
        setExportFolderSnackbar(formatExportProjectFolderError(reason))
      })
  }

  const handleImportReady = (source: ImportSource): void => {
    setImportErrors(null)
    setImportSource(source)
  }
  const handleImportError = (errors: string[]): void => {
    setImportSource(null)
    setImportErrors(errors)
  }

  const handleImportApplied = (summary: ImportApplySummary): void => {
    setImportSource(null)
    setImportSnackbar(formatImportSnackbar(summary))
  }

  useUndoRedoShortcuts(appMode === 'edit')

  const activeNode =
    project !== null && activeNodeId !== null
      ? (project.mapNodes.find((node) => node.id === activeNodeId) ?? null)
      : null

  useEffect(() => {
    if (pendingChild === null) return
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setPendingChild(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [pendingChild])

  useEffect(() => {
    if (project === null) return
    const preferred = project.activeMapNodeId
    if (preferred === null) return
    if (!project.mapNodes.some((node) => node.id === preferred)) return
    if (useMapStore.getState().activeNodeId !== preferred) {
      useMapStore.getState().setActiveNode(preferred)
    }
  }, [project])

  if (project === null) {
    return <div className="map-pane map-pane-empty">{he.map.noActiveNode}</div>
  }

  const navigateTo = (nodeId: ID): void => {
    const currentProject = useProjectStore.getState().project
    if (currentProject === null) return
    const mapState = useMapStore.getState()
    if (mapState.activeNodeId !== nodeId) {
      mapState.setActiveNode(nodeId)
    }
    if (currentProject.activeMapNodeId !== nodeId) {
      useProjectStore.getState().replaceProjectNoHistory((current) => ({
        ...current,
        activeMapNodeId: nodeId
      }))
    }
    setPendingChild((current) => (current !== null && current.parentId !== nodeId ? null : current))
    setVectorCropParentId((current) => (current === nodeId ? current : null))
    setFlowError(null)
  }

  const handleAddChild = (parent: MapNode): void => {
    if (!canAddChild(parent).allowed) return
    setFlowError(null)
    if (parent.vector !== undefined) {
      setVectorCropParentId(parent.id)
      return
    }
    void window.shelterApi
      .pickImage()
      .then((pick) => {
        if (pick === null) return
        setImportError(null)
        setImportDraft({ kind: 'child', parent, pick })
      })
      .catch((reason: unknown) => {
        setFlowError(`${he.map.importImage.pickFailed}: ${describeError(reason)}`)
      })
  }

  const handleAddRoot = (): void => {
    setFlowError(null)
    void window.shelterApi
      .pickImage()
      .then((pick) => {
        if (pick === null) return
        setImportError(null)
        setImportDraft({ kind: 'root', pick })
      })
      .catch((reason: unknown) => {
        setFlowError(`${he.map.importImage.pickFailed}: ${describeError(reason)}`)
      })
  }

  const handleImportCancel = (): void => {
    if (importBusy) return
    setImportDraft(null)
    setImportError(null)
  }

  const handleImportConfirm = (name: string): void => {
    if (importDraft === null || importBusy) return
    const draft = importDraft
    setImportBusy(true)
    setImportError(null)
    void window.shelterApi
      .importImage(draft.pick.tempPath)
      .then(({ src }) => {
        if (draft.kind === 'child') {
          setPendingChild({
            parentId: draft.parent.id,
            depth: draft.parent.depth + 1,
            src,
            widthPx: draft.pick.widthPx,
            heightPx: draft.pick.heightPx,
            name
          })
        } else {
          const currentProject = useProjectStore.getState().project
          if (currentProject === null) {
            setImportDraft(null)
            setImportBusy(false)
            return
          }
          try {
            const rootNode = createRootMapNode({
              name,
              src,
              widthPx: draft.pick.widthPx,
              heightPx: draft.pick.heightPx,
              defaultAlertSeconds: currentProject.settings.fallbackAlertSeconds
            })
            useProjectStore.getState().replaceProject((current) => ({
              ...current,
              mapNodes: [...current.mapNodes, rootNode],
              activeMapNodeId: rootNode.id
            }))
            useMapStore.getState().setActiveNode(rootNode.id)
          } catch (error) {
            setFlowError(describeError(error))
          }
        }
        setImportDraft(null)
        setImportBusy(false)
      })
      .catch((reason: unknown) => {
        setImportError(`${he.map.importImage.importFailed}: ${describeError(reason)}`)
        setImportBusy(false)
      })
  }

  const handleAnchorChild = (point: Point2D): void => {
    if (pendingChild === null) return
    const currentProject = useProjectStore.getState().project
    if (currentProject === null) {
      setPendingChild(null)
      return
    }
    const parent = currentProject.mapNodes.find((node) => node.id === pendingChild.parentId)
    if (parent === undefined) {
      setPendingChild(null)
      return
    }
    try {
      const child = createChildMapNode({
        parent,
        name: pendingChild.name,
        src: pendingChild.src,
        widthPx: pendingChild.widthPx,
        heightPx: pendingChild.heightPx,
        anchorOnParent: point
      })
      useProjectStore.getState().replaceProject((current) => ({
        ...current,
        mapNodes: [...current.mapNodes, child],
        activeMapNodeId: child.id
      }))
      useMapStore.getState().setActiveNode(child.id)
    } catch (error) {
      setFlowError(describeError(error))
    }
    setPendingChild(null)
  }

  const handleRenameNode = (nodeId: ID, name: string): void => {
    const current = useProjectStore.getState().project
    if (current === null) return
    const node = current.mapNodes.find((candidate) => candidate.id === nodeId)
    if (node === undefined || node.name === name) return
    useProjectStore.getState().replaceProject((project) => ({
      ...project,
      mapNodes: project.mapNodes.map((candidate) =>
        candidate.id === nodeId ? { ...candidate, name } : candidate
      )
    }))
  }

  const handleDeleteSubtree = (nodeId: ID): void => {
    const currentProject = useProjectStore.getState().project
    if (currentProject === null) return
    const result = deleteMapNodeSubtree(currentProject, nodeId)
    if (result === null) return

    const mapState = useMapStore.getState()
    const activeDeleted =
      mapState.activeNodeId !== null && result.deletedIds.has(mapState.activeNodeId)
    if (activeDeleted) {
      mapState.setActiveNode(result.nextActiveNodeId)
    }
    mapState.dropCachedViewports(result.deletedIds)
    const selected = mapState.selectedEntity
    if (selected !== null) {
      const stillExists =
        selected.kind === 'shelter'
          ? result.project.shelters.some((shelter) => shelter.id === selected.id)
          : selected.kind === 'group'
            ? result.project.groups.some((group) => group.id === selected.id)
            : result.project.coverageZones.some((zone) => zone.id === selected.id)
      if (!stillExists) mapState.setSelectedEntity(null)
    }
    useProjectStore.getState().replaceProject(() => result.project)
    setPendingChild((current) =>
      current !== null && result.deletedIds.has(current.parentId) ? null : current
    )
    setVectorCropParentId((current) =>
      current !== null && result.deletedIds.has(current) ? null : current
    )
  }

  return (
    <div className="map-workspace">
      <aside className="map-side-panel">
        <ActionsSection
          key={activeNode?.id ?? 'none'}
          project={project}
          activeNode={activeNode}
          onAddRoot={handleAddRoot}
          onAddChild={handleAddChild}
          onRenameNode={handleRenameNode}
          onDeleteSubtree={handleDeleteSubtree}
          onOpenSituationReport={(nodeId) => handleOpenReport('situation', nodeId)}
          onExportProject={() => setReportTarget({ reportType: 'project' })}
          onExportProjectFolder={handleExportProjectFolder}
          onImportReady={handleImportReady}
          onImportError={handleImportError}
          onCreateVectorMap={() => setCreateVectorOpen(true)}
          onOpenAbout={onOpenAbout}
        />
        <TreePanel project={project} activeNodeId={activeNodeId} onNavigate={navigateTo} />
        <LayerToggles />
        <SearchBox />
        <TypesPalette />
        <GroupsPanel />
        <UncoveredGroupsPanel />
      </aside>
      <main className="map-main">
        <MapBreadcrumb
          nodes={project.mapNodes}
          activeNodeId={activeNodeId}
          onNavigate={navigateTo}
        />
        <RootAlertEditor
          key={activeNode?.id ?? 'none'}
          node={activeNode}
          fallbackAlertSeconds={project.settings.fallbackAlertSeconds}
        />
        {flowError !== null ? <div className="map-flow-error">{flowError}</div> : null}
        <div className="map-pane-host">
          <MapPane
            pendingChild={pendingChild}
            onAnchorPendingChild={handleAnchorChild}
            onCancelPendingChild={() => setPendingChild(null)}
            vectorCropParentId={vectorCropParentId}
            onCancelVectorCrop={() => setVectorCropParentId(null)}
          />
        </div>
      </main>
      <DetailPanel onOpenReport={handleOpenReport} />
      {reportTarget !== null ? (
        <ReportPreviewDialog
          open
          reportType={reportTarget.reportType}
          entityId={reportTarget.entityId}
          project={project}
          onClose={() => setReportTarget(null)}
          onExported={(result) => {
            setReportSnackbar({
              severity: 'success',
              message: formatSavedSnackbar(result)
            })
          }}
          onExportError={(message) => {
            setReportSnackbar({
              severity: 'error',
              message: formatErrorSnackbar(message)
            })
          }}
        />
      ) : null}
      {reportSnackbar !== null ? (
        <Snackbar
          open
          autoHideDuration={6000}
          onClose={() => setReportSnackbar(null)}
          dir="rtl"
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert severity={reportSnackbar.severity} onClose={() => setReportSnackbar(null)}>
            <Bdi>{reportSnackbar.message}</Bdi>
          </Alert>
        </Snackbar>
      ) : null}
      {importSource !== null ? (
        <ImportPreviewDialog
          source={importSource}
          onClose={() => setImportSource(null)}
          onApplied={handleImportApplied}
        />
      ) : null}
      {importErrors !== null ? (
        <ImportErrorDialog
          title={he.import.errorTitle}
          errors={importErrors}
          onClose={() => setImportErrors(null)}
        />
      ) : null}
      {importSnackbar !== null ? (
        <Snackbar
          open
          autoHideDuration={6000}
          onClose={() => setImportSnackbar(null)}
          dir="rtl"
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert severity="success" onClose={() => setImportSnackbar(null)}>
            <Bdi>{importSnackbar}</Bdi>
          </Alert>
        </Snackbar>
      ) : null}
      {exportFolderSnackbar !== null ? (
        <Snackbar
          open
          autoHideDuration={6000}
          onClose={() => setExportFolderSnackbar(null)}
          dir="rtl"
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert
            severity={exportFolderSnackbar.severity}
            onClose={() => setExportFolderSnackbar(null)}
          >
            <Bdi>{exportFolderSnackbar.message}</Bdi>
          </Alert>
        </Snackbar>
      ) : null}
      {invalidNodesNoticePending && invalidMapNodes.length > 0 ? (
        <div className="modal-backdrop" role="presentation">
          <div
            ref={invalidNoticeRef}
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invalid-nodes-notice-title"
            tabIndex={-1}
          >
            <h2 id="invalid-nodes-notice-title">{he.map.invalidNodes.badge}</h2>
            <p className="modal-body">
              <BidiTemplate
                template={he.map.invalidNodes.notice}
                values={{ count: invalidMapNodes.length }}
              />
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="map-button map-button-primary"
                onClick={dismissInvalidNodesNotice}
              >
                {he.map.invalidNodes.dismiss}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {createVectorOpen ? (
        <CreateVectorMapDialog open onClose={() => setCreateVectorOpen(false)} />
      ) : null}
      {importDraft !== null ? (
        <ImportImageDialog
          pick={importDraft.pick}
          defaultName={
            importDraft.kind === 'child'
              ? defaultNodeNameForDepth(importDraft.parent.depth + 1)
              : defaultNodeNameForDepth(0)
          }
          title={
            importDraft.kind === 'child'
              ? he.map.importImage.titleChild
              : he.map.importImage.titleRoot
          }
          onConfirm={handleImportConfirm}
          onCancel={handleImportCancel}
          busy={importBusy}
          error={importError}
        />
      ) : null}
    </div>
  )
}
