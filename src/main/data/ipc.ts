import { BrowserWindow, dialog, ipcMain } from 'electron'
import { dirname, isAbsolute } from 'node:path'
import type { OpenDialogOptions } from 'electron'
import type { RepositoryAdapter } from '../../shared/data/adapter'
import { isImageExtension, isValidImageSrc } from '../../shared/data/imagePath'
import {
  deletePack,
  getPackTile,
  importPack,
  isValidPackId,
  listPacks
} from '../../shared/data/vectorPacks'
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

const OPEN_PACK_FILTERS: OpenDialogOptions['filters'] = [
  { name: 'PMTiles', extensions: ['pmtiles'] }
]

async function resolveDataDir(adapter: RepositoryAdapter): Promise<string> {
  return dirname((await adapter.getLocation()).path)
}

export function registerVectorPacksIpc(adapter: RepositoryAdapter): void {
  ipcMain.handle('packs:list', async () => {
    const dataDir = await resolveDataDir(adapter)
    return { packs: await listPacks(dataDir) }
  })

  ipcMain.handle('packs:pickAndImport', async (event) => {
    const owner = BrowserWindow.fromWebContents(event.sender)
    const options: OpenDialogOptions = {
      title: 'בחירת חבילת מפות',
      properties: ['openFile'],
      filters: OPEN_PACK_FILTERS
    }
    const result =
      owner !== null && owner !== undefined
        ? await dialog.showOpenDialog(owner, options)
        : await dialog.showOpenDialog(options)
    if (result.canceled || result.filePaths.length === 0) return null
    const dataDir = await resolveDataDir(adapter)
    return importPack(dataDir, result.filePaths[0])
  })

  ipcMain.handle('packs:delete', async (event, packId: unknown) => {
    void event
    if (!isValidPackId(packId)) return { error: 'packs.invalidPackId' }
    try {
      const dataDir = await resolveDataDir(adapter)
      const loaded = await adapter.loadAll()
      const referenced = loaded.data?.mapNodes.some(
        (node) => (node as { vector?: { packId?: string } }).vector?.packId === packId
      )
      if (referenced === true) return { error: 'packs.inUse' }
      await deletePack(dataDir, packId)
      return { deleted: true }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (message === 'packs.notFound') return { error: 'packs.notFound' }
      return { error: 'packs.deleteFailed' }
    }
  })

  ipcMain.handle(
    'packs:getTile',
    async (event, packId: unknown, z: unknown, x: unknown, y: unknown) => {
      void event
      if (!isValidPackId(packId)) throw new RangeError('packs.invalidPackId')
      if (typeof z !== 'number' || typeof x !== 'number' || typeof y !== 'number') {
        throw new RangeError('packs.invalidTile')
      }
      const dataDir = await resolveDataDir(adapter)
      const data = await getPackTile(dataDir, packId, z, x, y)
      return { data }
    }
  )
}
