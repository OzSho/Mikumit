import { BrowserWindow, ipcMain } from 'electron'
import { dirname, isAbsolute } from 'node:path'
import type { RepositoryAdapter } from '../../shared/data/adapter'
import { isImageExtension, isValidImageSrc } from '../../shared/data/imagePath'
import {
  readMapSourceConfig,
  validateMapSourceConfig,
  writeMapSourceConfig
} from '../../shared/data/mapSourceConfig'
import type { ProjectData } from '../../shared/domain/types'
import { createImageStore, type ImageStore } from './imageStore'

const ERROR_IMPORT_ARG =
  'maps:importImage tempPath must be a non-empty absolute path with an image extension'
const ERROR_READ_SRC_ARG = 'maps:readImageBytes src must match maps/<uuid>.<ext>'

export function validateSavePayload(data: unknown): asserts data is ProjectData {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error('data:saveAll payload must be an object with a numeric schemaVersion')
  }
  const schemaVersion = (data as { schemaVersion?: unknown }).schemaVersion
  if (typeof schemaVersion !== 'number' || !Number.isFinite(schemaVersion)) {
    throw new Error('data:saveAll payload must be an object with a numeric schemaVersion')
  }
}

export function registerDataIpc(adapter: RepositoryAdapter): void {
  ipcMain.handle('data:loadAll', () => adapter.loadAll())
  ipcMain.handle('data:saveAll', (event, data: unknown) => {
    void event
    validateSavePayload(data)
    return adapter.saveAll(data)
  })
  ipcMain.handle('data:getLocation', () => adapter.getLocation())
}

export function validateImportImageArg(value: unknown): asserts value is string {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value.includes('\0') ||
    !isAbsolute(value) ||
    !isImageExtension(value)
  ) {
    throw new Error(ERROR_IMPORT_ARG)
  }
}

export function validateMapSrcArg(value: unknown): asserts value is string {
  if (typeof value !== 'string' || !isValidImageSrc(value)) {
    throw new Error(ERROR_READ_SRC_ARG)
  }
}

export function registerMapIpc(adapter: RepositoryAdapter, store?: ImageStore): void {
  const imageStore =
    store ??
    createImageStore(async () => {
      const location = await adapter.getLocation()
      return location.path
    })

  ipcMain.handle('maps:pickImage', (event) => {
    const owner = BrowserWindow.fromWebContents(event.sender)
    return imageStore.pickImageFile(owner)
  })

  ipcMain.handle('maps:importImage', (event, tempPath: unknown) => {
    void event
    validateImportImageArg(tempPath)
    return imageStore.importImage(tempPath)
  })

  ipcMain.handle('maps:readImageBytes', (event, src: unknown) => {
    void event
    validateMapSrcArg(src)
    return imageStore.readImageBytes(src)
  })
}

export function registerMapSourceIpc(adapter: RepositoryAdapter): void {
  ipcMain.handle('mapSource:read', async () => {
    const dir = dirname((await adapter.getLocation()).path)
    const config = await readMapSourceConfig(dir)
    return { config }
  })

  ipcMain.handle('mapSource:write', async (event, payload: unknown) => {
    void event
    if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
      return { saved: false, error: 'mapSource.invalidConfig' }
    }
    const validation = validateMapSourceConfig((payload as { config?: unknown }).config)
    if (!validation.ok) {
      return { saved: false, error: 'mapSource.invalidConfig' }
    }
    try {
      const dir = dirname((await adapter.getLocation()).path)
      await writeMapSourceConfig(dir, validation.config)
      return { saved: true }
    } catch {
      return { saved: false, error: 'mapSource.writeFailed' }
    }
  })
}
