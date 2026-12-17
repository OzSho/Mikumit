import { join } from 'node:path'
import type { ReportExportResult } from '../../shared/reports/reportApi'
import type { SaveDialogResultLike } from './pdfExporter'

export interface JsonExporterDeps {
  getDefaultSaveDir: () => string
  writeFile: (filePath: string, data: string) => Promise<void>
  showSaveDialog: (defaultPath: string) => Promise<SaveDialogResultLike>
}

export interface JsonExportFileOptions {
  data: unknown
  suggestedName: string
  deps: JsonExporterDeps
}

export async function exportJsonFile(
  options: JsonExportFileOptions
): Promise<ReportExportResult> {
  const { data, suggestedName, deps } = options
  const defaultPath = join(deps.getDefaultSaveDir(), suggestedName)
  const dialogResult = await deps.showSaveDialog(defaultPath)
  if (dialogResult.canceled || dialogResult.filePath === undefined) {
    return { saved: false }
  }

  const serialized = `${JSON.stringify(data, null, 2)}\n`
  await deps.writeFile(dialogResult.filePath, serialized)
  return {
    saved: true,
    path: dialogResult.filePath,
    bytesWritten: Buffer.byteLength(serialized, 'utf8')
  }
}
