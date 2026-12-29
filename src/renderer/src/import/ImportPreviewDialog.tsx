import { useEffect, useMemo, useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Typography from '@mui/material/Typography'
import {
  computeImageCopyPlan,
  listMissingImages,
  mapFilesToSrcSet
} from '../../../shared/import/importImages'
import { planMerge } from '../../../shared/import/mergeProject'
import type { ProjectData } from '../../../shared/domain/types'
import { he } from '../i18n/he'
import { Bdi, BidiTemplate } from '../ui/Bdi'
import { useProjectStore } from '../stores/projectStore'
import {
  countProjectEntities,
  emptyEntityCounts,
  formatPreviewCounts,
  groupConflicts,
  prepareReplaceProject,
  type ImportApplySummary,
  type ImportSource
} from './importUi'

type ImportMode = 'merge' | 'replace'

type LocalMapsState =
  | { status: 'loading' }
  | { status: 'ready'; mapsFiles: string[] }
  | { status: 'error'; message: string }

export interface ImportPreviewDialogProps {
  source: ImportSource
  onClose: () => void
  onApplied: (summary: ImportApplySummary) => void
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function uniqueStrings(items: readonly string[]): string[] {
  return [...new Set(items)]
}

export function ImportPreviewDialog({
  source,
  onClose,
  onApplied
}: ImportPreviewDialogProps): React.JSX.Element {
  const localProject = useProjectStore((state) => state.project)
  const [mode, setMode] = useState<ImportMode>('merge')
  const [busy, setBusy] = useState(false)
  const [applyError, setApplyError] = useState<string | null>(null)
  const [localMaps, setLocalMaps] = useState<LocalMapsState>({ status: 'loading' })

  useEffect(() => {
    let active = true
    window.shelterApi
      .listLocalMaps()
      .then((result) => {
        if (!active) return
        setLocalMaps({ status: 'ready', mapsFiles: result.mapsFiles })
      })
      .catch((error: unknown) => {
        if (!active) return
        setLocalMaps({ status: 'error', message: describeError(error) })
      })
    return () => {
      active = false
    }
  }, [])

  const mergePlan = useMemo(
    () => (mode === 'merge' && localProject !== null ? planMerge(localProject, source.data) : null),
    [mode, localProject, source.data]
  )

  const localSrcSet = useMemo(
    () =>
      localMaps.status === 'ready' ? mapFilesToSrcSet(localMaps.mapsFiles) : new Set<string>(),
    [localMaps]
  )

  const missingIncomingImages = useMemo(
    () => listMissingImages(source.data, localSrcSet),
    [source.data, localSrcSet]
  )

  const conflictGroups = useMemo(
    () => (mergePlan !== null ? groupConflicts(mergePlan.conflicts) : []),
    [mergePlan]
  )

  const applyDisabled = busy || localMaps.status !== 'ready' || localProject === null

  const handleClose = (): void => {
    if (busy) return
    onClose()
  }

  const handleApply = async (): Promise<void> => {
    if (applyDisabled || localMaps.status !== 'ready' || localProject === null) return
    if (mode === 'merge' && mergePlan === null) return

    setBusy(true)
    setApplyError(null)
    try {
      let finalMapsFiles: string[] = localMaps.mapsFiles
      if (source.kind === 'folder') {
        const copyPlan = computeImageCopyPlan(source.mapsFiles ?? [], localMaps.mapsFiles, mode)
        const copyResult = await window.shelterApi.applyImportImages({
          folderPath: source.path,
          copyPlan
        })
        if (copyResult.errors.length > 0) {
          setApplyError(he.import.copyErrors.replace('{message}', copyResult.errors.join('; ')))
          setBusy(false)
          return
        }
        finalMapsFiles =
          mode === 'replace'
            ? uniqueStrings(source.mapsFiles ?? [])
            : uniqueStrings([...localMaps.mapsFiles, ...(source.mapsFiles ?? [])])
      }

      let nextProject: ProjectData
      let summary: ImportApplySummary
      const finalSrcSet = mapFilesToSrcSet(finalMapsFiles)

      if (mode === 'merge') {
        if (mergePlan === null) return
        nextProject = mergePlan.merged
        summary = {
          mode: 'merge',
          addedCounts: mergePlan.addedCounts,
          unchangedCounts: mergePlan.unchangedCounts,
          skippedConflictCount: mergePlan.conflicts.length,
          missingImageCount: listMissingImages(nextProject, finalSrcSet).length
        }
        useProjectStore.getState().replaceProject(() => nextProject)
      } else {
        nextProject = prepareReplaceProject(source.data)
        summary = {
          mode: 'replace',
          addedCounts: countProjectEntities(nextProject),
          unchangedCounts: emptyEntityCounts(),
          skippedConflictCount: 0,
          missingImageCount: listMissingImages(nextProject, finalSrcSet).length
        }
        useProjectStore.getState().loadFrom(nextProject)
      }

      onApplied(summary)
      setBusy(false)
    } catch (error) {
      setApplyError(he.import.applyFailed.replace('{message}', describeError(error)))
      setBusy(false)
    }
  }

  return (
    <Dialog
      open
      onClose={handleClose}
      dir="rtl"
      fullWidth
      maxWidth="md"
      aria-label={he.import.previewTitle}
    >
      <DialogTitle>{he.import.previewTitle}</DialogTitle>
      <DialogContent dividers>
        <div className="import-preview-section">
          <Typography variant="subtitle2">{he.import.sourceLabel}</Typography>
          <div>{source.kind === 'file' ? he.import.sourceFile : he.import.sourceFolder}</div>
          <div className="import-preview-path" dir="ltr">
            {source.path}
          </div>
        </div>

        <div className="import-preview-section">
          <Typography variant="subtitle2">{he.import.incomingProject}</Typography>
          <div>
            <BidiTemplate template={he.import.metaName} values={{ name: source.data.meta.name }} />
          </div>
          <div>
            <BidiTemplate
              template={he.import.schemaVersion}
              values={{ version: source.data.schemaVersion }}
            />
          </div>
          <div>
            <Bdi>{formatPreviewCounts(source.data)}</Bdi>
          </div>
        </div>

        {source.kind === 'folder' ? (
          <div className="import-preview-section">
            <BidiTemplate
              template={he.import.mapsIncluded}
              values={{ count: source.mapsFiles?.length ?? 0 }}
            />
          </div>
        ) : null}

        {source.kind === 'file' && missingIncomingImages.length > 0 ? (
          <Alert severity="warning" sx={{ mb: 2 }}>
            <BidiTemplate
              template={he.import.missingImagesBanner}
              values={{ count: missingIncomingImages.length }}
            />
          </Alert>
        ) : null}

        <div className="import-preview-section">
          <Typography variant="subtitle2">{he.import.modeLabel}</Typography>
          <RadioGroup
            value={mode}
            onChange={(event) => {
              setMode(event.target.value as ImportMode)
              setApplyError(null)
            }}
          >
            <FormControlLabel
              value="merge"
              disabled={busy}
              control={<Radio />}
              label={he.import.modeMerge}
            />
            <FormControlLabel
              value="replace"
              disabled={busy}
              control={<Radio color="error" />}
              label={<span className="import-mode-replace">{he.import.modeReplace}</span>}
            />
          </RadioGroup>
        </div>

        {mode === 'replace' ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {he.import.replaceWarning}
          </Alert>
        ) : null}

        {mode === 'merge' && conflictGroups.length > 0 ? (
          <div className="import-conflicts">
            <Typography variant="subtitle2">
              <BidiTemplate
                template={he.import.conflictsHeader}
                values={{ count: mergePlan?.conflicts.length ?? 0 }}
              />
            </Typography>
            <Typography variant="body2">{he.import.conflictsNote}</Typography>
            {conflictGroups.map((group) => (
              <div key={group.kind} className="import-conflict-group">
                <Typography variant="subtitle2">{group.label}</Typography>
                <ul>
                  {group.items.map((item) => (
                    <li key={`${group.kind}:${item.id}`}>
                      <span>{item.id}</span>
                      {item.localLabel !== undefined ? (
                        <span>
                          {' · '}
                          <BidiTemplate
                            template={he.import.conflictLocal}
                            values={{ label: item.localLabel }}
                          />
                        </span>
                      ) : null}
                      {item.incomingLabel !== undefined ? (
                        <span>
                          {' · '}
                          <BidiTemplate
                            template={he.import.conflictIncoming}
                            values={{ label: item.incomingLabel }}
                          />
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null}

        {localMaps.status === 'loading' ? (
          <Typography variant="body2" sx={{ mt: 1 }}>
            {he.import.loadingLocalMaps}
          </Typography>
        ) : null}
        {localMaps.status === 'error' ? (
          <Alert severity="error" sx={{ mt: 1 }}>
            <Bdi>{he.import.localMapsError.replace('{message}', localMaps.message)}</Bdi>
          </Alert>
        ) : null}
        {applyError !== null ? (
          <Alert severity="error" role="alert" sx={{ mt: 1 }}>
            <Bdi>{applyError}</Bdi>
          </Alert>
        ) : null}
      </DialogContent>
      <DialogActions>
        <Button disabled={busy} onClick={handleClose}>
          {he.import.cancel}
        </Button>
        <Button
          variant="contained"
          disabled={applyDisabled}
          onClick={() => {
            void handleApply()
          }}
        >
          {busy ? <CircularProgress size={16} color="inherit" /> : he.import.apply}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
