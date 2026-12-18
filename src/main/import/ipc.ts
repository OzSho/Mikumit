import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { basename, isAbsolute, join } from 'node:path'
import { dialog, ipcMain, BrowserWindow } from 'electron'
import type {
  BrowserWindow as BrowserWindowType,
  MessageBoxOptions,
  OpenDialogOptions
} from 'electron'
import type { RepositoryAdapter } from '../../shared/data/adapter'
import { DATA_FILE_NAME } from '../../shared/data/dataFileName'
import { isImageExtension, mapsDirForDataFile } from '../../shared/data/imagePath'
import type {
  ExportProjectFolderPayload,
  ExportProjectFolderResult,
  ImportApplyImagesPayload,
  ImportApplyImagesResult,
  ImportFolderListing,
  ImportLocalMapsResult,
  ImportPathResult
} from '../../shared/import/importApi'

export type ImportIpcAdapter = Pick<RepositoryAdapter, 'getLocation'>

const JSON_FILTERS: OpenDialogOptions['filters'] = [{ name: 'קבצי JSON', extensions: ['json'] }]

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function errnoCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code
    return typeof code === 'string' ? code : undefined
  }
  return undefined
}

function isNotFound(error: unknown): boolean {
  const code = errnoCode(error)
  return code === 'ENOENT' || code === 'ENOTDIR'
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function validateAbsolutePathArg(value: unknown, label: string): asserts value is string {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value.includes('\0') ||
    !isAbsolute(value)
  ) {
    throw new Error(`${label} must be a non-empty absolute path`)
  }
}

function validateBareFileName(value: unknown, label: string): asserts value is string {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value.includes('\0') ||
    value.includes('/') ||
    value.includes('\\') ||
    value === '.' ||
    value === '..' ||
    basename(value) !== value ||
    !isImageExtension(value)
  ) {
    throw new Error(`${label} must be a bare image filename`)
  }
}

function validateFileNameArray(value: unknown, label: string): asserts value is string[] {
  if (!Array.isArray(value)) {
    throw new Error(`${label} must be an array of filenames`)
  }
  value.forEach((entry, index) => {
    validateBareFileName(entry, `${label}[${index}]`)
  })
}

export function validateApplyImagesPayload(
  payload: unknown
): asserts payload is ImportApplyImagesPayload {
  if (!isPlainObject(payload)) {
    throw new Error('import:applyImages payload must be { folderPath, copyPlan }')
  }
  validateAbsolutePathArg(payload.folderPath, 'import:applyImages folderPath')
  const copyPlan = payload.copyPlan
  if (!isPlainObject(copyPlan)) {
    throw new Error('import:applyImages copyPlan must be { toCopy, toDelete }')
  }
  validateFileNameArray(copyPlan.toCopy, 'copyPlan.toCopy')
  validateFileNameArray(copyPlan.toDelete, 'copyPlan.toDelete')
}

export function validateExportProjectFolderPayload(
  payload: unknown
): asserts payload is ExportProjectFolderPayload {
  if (!isPlainObject(payload)) {
    throw new Error('reports:exportProjectFolder payload must be { data: ProjectData }')
  }
  const data = payload.data
  if (
    !isPlainObject(data) ||
    typeof data.schemaVersion !== 'number' ||
    !Number.isFinite(data.schemaVersion)
  ) {
    throw new Error(
      'reports:exportProjectFolder payload must contain an object with a numeric schemaVersion'
    )
  }
}

function isBackupName(name: string): boolean {
  return name.endsWith('.bak') || name.includes('.bak.')
}

async function readDirectoryEntries(dirPath: string): Promise<import('node:fs').Dirent[]> {
  try {
    return await readdir(dirPath, { withFileTypes: true })
  } catch (error) {
    if (isNotFound(error)) return []
    throw error
  }
}

async function listImageFiles(dirPath: string): Promise<string[]> {
  const entries = await readDirectoryEntries(dirPath)
  return entries
    .filter((entry) => entry.isFile() && isImageExtension(entry.name))
    .map((entry) => entry.name)
    .sort()
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await stat(path)
    return true
  } catch (error) {
    if (isNotFound(error)) return false
    throw error
  }
}

async function showOpenDialog(
  owner: BrowserWindowType | null,
  options: OpenDialogOptions
): Promise<Electron.OpenDialogReturnValue> {
  return owner !== null ? dialog.showOpenDialog(owner, options) : dialog.showOpenDialog(options)
}

async function showMessageBox(
  owner: BrowserWindowType | null,
  options: MessageBoxOptions
): Promise<Electron.MessageBoxReturnValue> {
  return owner !== null ? dialog.showMessageBox(owner, options) : dialog.showMessageBox(options)
}

async function pickPath(
  owner: BrowserWindowType | null,
  options: OpenDialogOptions
): Promise<ImportPathResult | null> {
  const result = await showOpenDialog(owner, options)
  if (result.canceled || result.filePaths.length === 0) return null
  return { path: result.filePaths[0] }
}

async function countFilesRecursive(dirPath: string): Promise<number> {
  const entries = await readDirectoryEntries(dirPath)
  let count = 0
  for (const entry of entries) {
    if (entry.isDirectory()) {
      count += await countFilesRecursive(join(dirPath, entry.name))
    } else if (entry.isFile()) {
      count += 1
    }
  }
  return count
}

export function registerImportIpc(adapter: ImportIpcAdapter): void {
  ipcMain.handle('import:openJsonFile', (event) => {
    const owner = BrowserWindow.fromWebContents(event.sender)
    return pickPath(owner, {
      title: 'ייבוא פרויקט מקובץ JSON',
      properties: ['openFile'],
      filters: JSON_FILTERS
    })
  })

  ipcMain.handle('import:openFolder', (event) => {
    const owner = BrowserWindow.fromWebContents(event.sender)
    return pickPath(owner, {
      title: 'ייבוא פרויקט מתיקייה',
      properties: ['openDirectory']
    })
  })

  ipcMain.handle('import:readJsonFile', (event, path: unknown) => {
    void event
    validateAbsolutePathArg(path, 'import:readJsonFile path')
    return readFile(path, 'utf8').then((content) => ({ content }))
  })

  ipcMain.handle('import:listFolderFiles', (event, folderPath: unknown) => {
    void event
    validateAbsolutePathArg(folderPath, 'import:listFolderFiles folderPath')
    return listFolderFiles(folderPath)
  })

  async function listFolderFiles(folderPath: string): Promise<ImportFolderListing> {
    let dataJson: string | null = null
    try {
      dataJson = await readFile(join(folderPath, DATA_FILE_NAME), 'utf8')
    } catch (error) {
      if (!isNotFound(error)) throw error
    }

    const mapsDir = join(folderPath, 'maps')
    const mapsFiles = await listImageFiles(mapsDir)
    let totalMapsBytes = 0
    for (const fileName of mapsFiles) {
      try {
        const fileStat = await stat(join(mapsDir, fileName))
        if (fileStat.isFile()) totalMapsBytes += fileStat.size
      } catch (error) {
        if (!isNotFound(error)) throw error
      }
    }

    return { dataJson, mapsFiles, totalMapsBytes }
  }

  ipcMain.handle('import:listLocalMaps', async () => {
    const location = await adapter.getLocation()
    const mapsDir = mapsDirForDataFile(location.path)
    const mapsFiles = await listImageFiles(mapsDir)
    const result: ImportLocalMapsResult = { mapsFiles }
    return result
  })

  ipcMain.handle('import:applyImages', (event, payload: unknown) => {
    void event
    validateApplyImagesPayload(payload)
    return applyImages(adapter, payload)
  })

  async function applyImages(
    ipcAdapter: ImportIpcAdapter,
    payload: ImportApplyImagesPayload
  ): Promise<ImportApplyImagesResult> {
    const location = await ipcAdapter.getLocation()
    const localMapsDir = mapsDirForDataFile(location.path)
    const sourceMapsDir = join(payload.folderPath, 'maps')
    const result: ImportApplyImagesResult = { copied: 0, deleted: 0, errors: [] }

    for (const fileName of payload.copyPlan.toDelete) {
      const targetPath = join(localMapsDir, fileName)
      try {
        const existed = await pathExists(targetPath)
        await rm(targetPath, { force: true })
        if (existed) result.deleted += 1
      } catch (error) {
        result.errors.push(`${fileName}: ${describeError(error)}`)
      }
    }

    if (payload.copyPlan.toCopy.length > 0) {
      await mkdir(localMapsDir, { recursive: true })
    }

    for (const fileName of payload.copyPlan.toCopy) {
      const sourcePath = join(sourceMapsDir, fileName)
      const targetPath = join(localMapsDir, fileName)
      try {
        const sourceStat = await stat(sourcePath)
        if (!sourceStat.isFile()) {
          result.errors.push(`${fileName}: source is not a file`)
          continue
        }
      } catch (error) {
        if (isNotFound(error)) {
          result.errors.push(`${fileName}: missing source file`)
          continue
        }
        result.errors.push(`${fileName}: ${describeError(error)}`)
        continue
      }
      try {
        await cp(sourcePath, targetPath)
        result.copied += 1
      } catch (error) {
        result.errors.push(`${fileName}: ${describeError(error)}`)
      }
    }

    return result
  }
}

export function registerProjectFolderExportIpc(adapter: ImportIpcAdapter): void {
  ipcMain.handle('reports:exportProjectFolder', (event, payload: unknown) => {
    validateExportProjectFolderPayload(payload)
    const owner = BrowserWindow.fromWebContents(event.sender)
    return exportProjectFolder(adapter, owner, payload)
  })
}

async function exportProjectFolder(
  adapter: ImportIpcAdapter,
  owner: BrowserWindowType | null,
  payload: ExportProjectFolderPayload
): Promise<ExportProjectFolderResult> {
  try {
    const picked = await showOpenDialog(owner, {
      title: 'ייצוא פרויקט לתיקייה',
      properties: ['openDirectory', 'createDirectory']
    })
    if (picked.canceled || picked.filePaths.length === 0) {
      return { saved: false }
    }

    const folderPath = picked.filePaths[0]
    const targetDataPath = join(folderPath, DATA_FILE_NAME)
    if (await pathExists(targetDataPath)) {
      const confirm = await showMessageBox(owner, {
        type: 'warning',
        title: 'ייצוא פרויקט לתיקייה',
        message: 'בתיקייה שנבחרה קיים כבר קובץ פרויקט.',
        detail: 'המשך הייצוא יחליף את הקובץ ואת תיקיית התמונות בתיקייה זו.',
        buttons: ['החלפה', 'ביטול'],
        defaultId: 1,
        cancelId: 1,
        noLink: true
      })
      if (confirm.response !== 0) {
        return { saved: false }
      }
    }

    const targetMapsDir = join(folderPath, 'maps')
    await rm(targetMapsDir, { recursive: true, force: true })
    await rm(targetDataPath, { force: true })
    await writeFile(targetDataPath, `${JSON.stringify(payload.data, null, 2)}\n`, 'utf8')

    let filesCopied = 0
    const location = await adapter.getLocation()
    const currentMapsDir = mapsDirForDataFile(location.path)
    let currentMapsIsDir = false
    try {
      currentMapsIsDir = (await stat(currentMapsDir)).isDirectory()
    } catch (error) {
      if (!isNotFound(error)) throw error
    }
    if (currentMapsIsDir) {
      await cp(currentMapsDir, targetMapsDir, {
        recursive: true,
        filter: (source) => !isBackupName(basename(source))
      })
      filesCopied = await countFilesRecursive(targetMapsDir)
    }

    return { saved: true, folderPath, filesCopied }
  } catch (error) {
    return { saved: false, error: describeError(error) }
  }
}
