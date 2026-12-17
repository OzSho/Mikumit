import { he } from '../i18n/he'
import { parseProjectJson, validateFolderImport, type ImportSource } from './importUi'

export type ImportFlowResult =
  | { ok: true; source: ImportSource }
  | { ok: false; errors: string[] }
  | null

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export async function importFromFile(): Promise<ImportFlowResult> {
  try {
    const picked = await window.shelterApi.openImportJsonFile()
    if (picked === null) return null
    const { content } = await window.shelterApi.readImportJsonFile(picked.path)
    const parsed = parseProjectJson(content)
    if (!parsed.ok) return { ok: false, errors: parsed.errors }
    return {
      ok: true,
      source: { kind: 'file', path: picked.path, data: parsed.data }
    }
  } catch (error) {
    return {
      ok: false,
      errors: [he.import.fileReadError.replace('{message}', describeError(error))]
    }
  }
}

export async function importFromFolder(): Promise<ImportFlowResult> {
  try {
    const picked = await window.shelterApi.openImportFolder()
    if (picked === null) return null
    const listing = await window.shelterApi.listImportFolderFiles(picked.path)
    const result = validateFolderImport(listing)
    if (!result.ok) return { ok: false, errors: result.errors }
    return {
      ok: true,
      source: {
        kind: 'folder',
        path: picked.path,
        data: result.data,
        mapsFiles: result.mapsFiles
      }
    }
  } catch (error) {
    return {
      ok: false,
      errors: [he.import.folderReadError.replace('{message}', describeError(error))]
    }
  }
}
