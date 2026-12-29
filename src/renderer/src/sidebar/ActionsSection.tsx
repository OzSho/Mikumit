import { useState } from 'react'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import {
  FileText,
  FolderDown,
  FolderPlus,
  FolderUp,
  Info,
  Map as MapIcon,
  Monitor,
  Moon,
  Pencil,
  Plus,
  Save,
  Sun,
  Trash2
} from 'lucide-react'
import type { ID, MapNode, ProjectData } from '../../../shared/domain/types'
import { planDeleteMapNode } from '../../../shared/map/deleteMapNode'
import { canAddChild } from '../../../shared/map/treePaths'
import { NameDialog } from '../forms/NameDialog'
import { importFromFile, importFromFolder } from '../import/importMenuFlow'
import type { ImportSource } from '../import/importUi'
import { he } from '../i18n/he'
import { DeleteNodeDialog } from '../map/DeleteNodeDialog'
import { useMapStore } from '../stores/mapStore'
import { useProjectStore } from '../stores/projectStore'
import { useThemeStore } from '../theme/themeStore'

export interface ActionsSectionProps {
  project: ProjectData
  activeNode: MapNode | null
  onAddRoot: () => void
  onAddChild: (parent: MapNode) => void
  onRenameNode: (nodeId: ID, name: string) => void
  onDeleteSubtree: (nodeId: ID) => void
  onOpenSituationReport: (nodeId: ID) => void
  onExportProject: () => void
  onExportProjectFolder?: () => void
  onImportReady?: (source: ImportSource) => void
  onImportError?: (errors: string[]) => void
  onCreateVectorMap?: () => void
  onOpenAbout?: () => void
}

export function ActionsSection({
  project,
  activeNode,
  onAddRoot,
  onAddChild,
  onRenameNode,
  onDeleteSubtree,
  onOpenSituationReport,
  onExportProject,
  onExportProjectFolder,
  onImportReady,
  onImportError,
  onCreateVectorMap,
  onOpenAbout
}: ActionsSectionProps): React.JSX.Element {
  const appMode = useMapStore((state) => state.appMode)
  const isEdit = appMode === 'edit'
  const themeMode = useThemeStore((state) => state.mode)
  const cycleThemeMode = useThemeStore((state) => state.cycleMode)
  const themeModeLabel =
    themeMode === 'light' ? he.theme.light : themeMode === 'dark' ? he.theme.dark : he.theme.system
  const themeToggleLabel = `${he.theme.label}: ${themeModeLabel}`
  const saveNow = useProjectStore((state) => state.saveNow)
  const [renameOpen, setRenameOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [exportAnchor, setExportAnchor] = useState<HTMLElement | null>(null)
  const [importAnchor, setImportAnchor] = useState<HTMLElement | null>(null)
  const [importBusy, setImportBusy] = useState(false)

  const permission = activeNode !== null ? canAddChild(activeNode) : null
  const childBlockedReason =
    permission !== null && !permission.allowed && permission.reason !== undefined
      ? permission.reason === 'map.depthLimit'
        ? he.map.tree.depthLimit
        : he.map.tree.parentUncalibrated
      : undefined
  const canAddChildNow = activeNode !== null && permission?.allowed === true
  const deletePlan =
    deleteOpen && activeNode !== null ? planDeleteMapNode(project, activeNode.id) : null

  const handleSave = (): void => {
    void saveNow().catch((reason: unknown) => {
      console.error('[actions] save failed:', reason)
    })
  }

  const runImport = (kind: 'file' | 'folder'): void => {
    if (importBusy) return
    setImportAnchor(null)
    setImportBusy(true)
    void (async () => {
      try {
        const result = kind === 'file' ? await importFromFile() : await importFromFolder()
        if (result === null) return
        if (!result.ok) {
          onImportError?.(result.errors)
          return
        }
        onImportReady?.(result.source)
      } finally {
        setImportBusy(false)
      }
    })()
  }

  return (
    <section className="sidebar-section actions-section" aria-label={he.actions.title}>
      <h2 className="sidebar-title">{he.actions.title}</h2>
      <div className="actions-buttons">
        {isEdit ? (
          <>
            <button
              type="button"
              className="actions-button"
              title={he.map.nodeToolbar.addRoot}
              aria-label={he.map.nodeToolbar.addRoot}
              onClick={onAddRoot}
            >
              <Plus size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="actions-button"
              title={he.map.vectorMap.create}
              aria-label={he.map.vectorMap.create}
              onClick={() => onCreateVectorMap?.()}
            >
              <MapIcon size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="actions-button"
              title={childBlockedReason ?? he.map.nodeToolbar.addChild}
              aria-label={he.map.nodeToolbar.addChild}
              disabled={!canAddChildNow}
              onClick={() => {
                if (canAddChildNow && activeNode !== null) onAddChild(activeNode)
              }}
            >
              <FolderPlus size={18} aria-hidden="true" />
            </button>
            {childBlockedReason !== undefined ? (
              <span className="actions-reason">{childBlockedReason}</span>
            ) : null}
            <button
              type="button"
              className="actions-button"
              title={he.map.nodeToolbar.rename}
              aria-label={he.map.nodeToolbar.rename}
              disabled={activeNode === null}
              onClick={() => {
                if (activeNode !== null) setRenameOpen(true)
              }}
            >
              <Pencil size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="actions-button actions-button-danger"
              title={he.map.nodeToolbar.delete}
              aria-label={he.map.nodeToolbar.delete}
              disabled={activeNode === null}
              onClick={() => {
                if (activeNode !== null) setDeleteOpen(true)
              }}
            >
              <Trash2 size={18} aria-hidden="true" />
            </button>
            <hr className="actions-divider" />
          </>
        ) : null}
        <button
          type="button"
          className="actions-button"
          title={he.map.nodeToolbar.situationReport}
          aria-label={he.map.nodeToolbar.situationReport}
          disabled={activeNode === null}
          onClick={() => {
            if (activeNode !== null) onOpenSituationReport(activeNode.id)
          }}
        >
          <FileText size={18} aria-hidden="true" />
        </button>
        {isEdit ? (
          <button
            type="button"
            className="actions-button"
            title={he.common.save}
            aria-label={he.common.save}
            onClick={handleSave}
          >
            <Save size={18} aria-hidden="true" />
          </button>
        ) : null}
        {isEdit ? (
          <button
            type="button"
            className="actions-button"
            title={he.import.menuButton}
            aria-label={he.import.menuButton}
            disabled={importBusy}
            onClick={(event) => setImportAnchor(event.currentTarget)}
          >
            <FolderDown size={18} aria-hidden="true" />
          </button>
        ) : null}
        <button
          type="button"
          className="actions-button"
          title={he.reports.exportProject}
          aria-label={he.reports.exportProject}
          onClick={(event) => setExportAnchor(event.currentTarget)}
        >
          <FolderUp size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="actions-button"
          title={themeToggleLabel}
          aria-label={themeToggleLabel}
          onClick={cycleThemeMode}
        >
          {themeMode === 'light' ? (
            <Sun size={18} aria-hidden="true" />
          ) : themeMode === 'dark' ? (
            <Moon size={18} aria-hidden="true" />
          ) : (
            <Monitor size={18} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          className="actions-button"
          title={he.about.open}
          aria-label={he.about.open}
          onClick={() => onOpenAbout?.()}
        >
          <Info size={18} aria-hidden="true" />
        </button>
      </div>
      {isEdit ? (
        <Menu
          anchorEl={importAnchor}
          open={importAnchor !== null}
          onClose={() => setImportAnchor(null)}
          dir="rtl"
        >
          <MenuItem
            disabled={importBusy}
            onClick={() => {
              setImportAnchor(null)
              runImport('file')
            }}
          >
            {he.import.menuFile}
          </MenuItem>
          <MenuItem
            disabled={importBusy}
            onClick={() => {
              setImportAnchor(null)
              runImport('folder')
            }}
          >
            {he.import.menuFolder}
          </MenuItem>
        </Menu>
      ) : null}
      <Menu
        anchorEl={exportAnchor}
        open={exportAnchor !== null}
        onClose={() => setExportAnchor(null)}
        dir="rtl"
      >
        <MenuItem
          onClick={() => {
            setExportAnchor(null)
            onExportProject()
          }}
        >
          {he.reports.exportProjectJson}
        </MenuItem>
        <MenuItem
          onClick={() => {
            setExportAnchor(null)
            onExportProjectFolder?.()
          }}
        >
          {he.reports.exportProjectFolder}
        </MenuItem>
      </Menu>
      {renameOpen && activeNode !== null ? (
        <NameDialog
          open={renameOpen}
          title={he.map.tree.renameTitle}
          label={he.map.tree.renameLabel}
          initialValue={activeNode.name}
          requiredMessage={he.common.requiredName}
          saveLabel={he.forms.common.save}
          cancelLabel={he.forms.common.cancel}
          onSave={(name) => {
            onRenameNode(activeNode.id, name)
            setRenameOpen(false)
          }}
          onCancel={() => setRenameOpen(false)}
        />
      ) : null}
      {deleteOpen && activeNode !== null && deletePlan !== null ? (
        <DeleteNodeDialog
          node={deletePlan.node}
          references={deletePlan.references}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => {
            const nodeId = activeNode.id
            setDeleteOpen(false)
            onDeleteSubtree(nodeId)
          }}
        />
      ) : null}
    </section>
  )
}
