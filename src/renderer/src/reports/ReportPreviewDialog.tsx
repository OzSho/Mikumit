import { useMemo, useState } from 'react'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import type { ID, ProjectData } from '../../../shared/domain/types'
import type { ReportExportResult } from '../../../shared/reports'
import { he } from '../i18n/he'
import {
  buildReport,
  suggestedExportName,
  type ReportType
} from './reportUi'

export interface ReportPreviewDialogProps {
  open: boolean
  reportType: ReportType
  entityId?: ID
  project: ProjectData
  onClose: () => void
  onExported: (result: ReportExportResult) => void
  onExportError: (message: string) => void
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function ReportPreviewDialog({
  open,
  reportType,
  entityId,
  project,
  onClose,
  onExported,
  onExportError
}: ReportPreviewDialogProps): React.JSX.Element | null {
  const [busy, setBusy] = useState<'pdf' | 'json' | null>(null)
  const built = useMemo(
    () => buildReport(project, { reportType, entityId }),
    [project, reportType, entityId]
  )

  if (built === null) return null

  const handleClose = (): void => {
    if (busy !== null) return
    onClose()
  }

  const handleExport = async (kind: 'pdf' | 'json'): Promise<void> => {
    if (busy !== null) return
    setBusy(kind)
    try {
      const result: ReportExportResult =
        kind === 'pdf'
          ? await window.shelterApi.exportPdf({
              html: built.html,
              suggestedName: suggestedExportName(built.filenameBase, 'pdf')
            })
          : await window.shelterApi.exportJson({
              data: built.json,
              suggestedName: suggestedExportName(built.filenameBase, 'json')
            })

      if (result.saved) {
        onExported(result)
        onClose()
      }
    } catch (error) {
      onExportError(describeError(error))
    } finally {
      setBusy(null)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="md"
      aria-label={he.reports.previewTitle}
    >
      <DialogTitle>{he.reports.previewTitle}</DialogTitle>
      <DialogContent>
        <div className="report-preview-frame">
          <iframe
            className="report-preview-iframe"
            srcDoc={built.html}
            sandbox="allow-same-origin"
            title={he.reports.previewTitle}
          />
        </div>
      </DialogContent>
      <DialogActions>
        {built.canPdf ? (
          <Button
            variant="contained"
            disabled={busy !== null}
            onClick={() => {
              void handleExport('pdf')
            }}
          >
            {busy === 'pdf' ? <CircularProgress size={16} color="inherit" /> : he.reports.exportPdf}
          </Button>
        ) : null}
        <Button
          variant={built.canPdf ? 'outlined' : 'contained'}
          disabled={busy !== null}
          onClick={() => {
            void handleExport('json')
          }}
        >
          {busy === 'json' ? (
            <CircularProgress size={16} color="inherit" />
          ) : (
            he.reports.exportJson
          )}
        </Button>
        <Button disabled={busy !== null} onClick={handleClose}>
          {he.reports.close}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
