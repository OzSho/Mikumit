import { randomUUID } from 'node:crypto'
import { constants as fsConstants } from 'node:fs'
import { copyFile, mkdir, open, readdir, readFile, rename, rm, stat, unlink } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import type { PMTiles, Source } from 'pmtiles'
import {
  PACK_FILE_EXTENSION,
  PACKS_DIR_NAME,
  PACKS_INDEX_FILE_NAME,
  PACKS_INDEX_SCHEMA_VERSION,
  emptyPackHeader,
  isValidPackId,
  type PackHeaderInfo,
  type PackImportResult,
  type PackIndexEntry,
  type PackListEntry
} from './vectorPacksTypes'

export {
  PACK_FILE_EXTENSION,
  PACKS_DIR_NAME,
  PACKS_INDEX_FILE_NAME,
  PACKS_INDEX_SCHEMA_VERSION,
  emptyPackHeader,
  isValidPackId,
  type PackHeaderInfo,
  type PackImportResult,
  type PackIndexEntry,
  type PackListEntry
} from './vectorPacksTypes'

const ERROR_INVALID_PACK_ID = 'packs.invalidPackId'
const ERROR_INVALID_SOURCE_PATH = 'packs.invalidSourcePath'
const ERROR_INVALID_EXTENSION = 'packs.invalidExtension'
const ERROR_INVALID_PACK = 'packs.invalidPack'
const ERROR_UNSUPPORTED_TILE_TYPE = 'packs.unsupportedTileType'
const ERROR_INVALID_TILE = 'packs.invalidTile'
const ERROR_NOT_FOUND = 'packs.notFound'

export type PackHeaderValidation =
  | ({ ok: true } & PackHeaderInfo)
  | { ok: false; error: string }

interface PacksIndexFile {
  schemaVersion: number
  packs: Record<string, PackIndexEntry>
}

interface ArchiveCacheEntry {
  key: string
  archive: PMTiles
}

const archiveCache = new Map<string, ArchiveCacheEntry>()

function emptyIndex(): PacksIndexFile {
  return { schemaVersion: PACKS_INDEX_SCHEMA_VERSION, packs: {} }
}

export function packsDirForDataDir(dataDir: string): string {
  if (typeof dataDir !== 'string' || dataDir.length === 0 || dataDir.includes('\0')) {
    throw new RangeError(ERROR_INVALID_SOURCE_PATH)
  }
  return join(dataDir, PACKS_DIR_NAME)
}

export function resolvePackPath(dataDir: string, packId: string): string {
  if (!isValidPackId(packId)) throw new RangeError(ERROR_INVALID_PACK_ID)
  return join(packsDirForDataDir(dataDir), `${packId}${PACK_FILE_EXTENSION}`)
}

function indexPath(dataDir: string): string {
  return join(packsDirForDataDir(dataDir), PACKS_INDEX_FILE_NAME)
}

function isNotFound(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'ENOENT'
  )
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isHeaderInfo(value: unknown): value is PackHeaderInfo {
  if (!isPlainObject(value)) return false
  if (typeof value.minZoom !== 'number' || typeof value.maxZoom !== 'number') return false
  if (typeof value.tileType !== 'number') return false
  const bounds = value.bounds
  if (bounds === null) return true
  if (!isPlainObject(bounds)) return false
  return (
    typeof bounds.north === 'number' &&
    typeof bounds.south === 'number' &&
    typeof bounds.east === 'number' &&
    typeof bounds.west === 'number'
  )
}

function isIndexEntry(value: unknown): value is PackIndexEntry {
  if (!isPlainObject(value)) return false
  return (
    typeof value.fileName === 'string' &&
    typeof value.importedAt === 'string' &&
    typeof value.sizeBytes === 'number' &&
    isHeaderInfo(value.header)
  )
}

async function readIndexFile(dataDir: string): Promise<PacksIndexFile> {
  let raw: string
  try {
    raw = await readFile(indexPath(dataDir), 'utf8')
  } catch (error) {
    if (isNotFound(error)) return emptyIndex()
    throw error
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return emptyIndex()
  }
  if (
    !isPlainObject(parsed) ||
    parsed.schemaVersion !== PACKS_INDEX_SCHEMA_VERSION ||
    !isPlainObject(parsed.packs)
  ) {
    return emptyIndex()
  }
  const packs: Record<string, PackIndexEntry> = {}
  for (const [packId, entry] of Object.entries(parsed.packs)) {
    if (isValidPackId(packId) && isIndexEntry(entry)) {
      packs[packId] = entry
    }
  }
  return { schemaVersion: PACKS_INDEX_SCHEMA_VERSION, packs }
}

async function writeIndexFile(dataDir: string, index: PacksIndexFile): Promise<void> {
  const dir = packsDirForDataDir(dataDir)
  await mkdir(dir, { recursive: true })
  const target = join(dir, PACKS_INDEX_FILE_NAME)
  const tmp = `${target}.tmp`
  const json = `${JSON.stringify(index, null, 2)}\n`
  await writeFileAtomic(tmp, target, json)
}

async function writeFileAtomic(tmp: string, target: string, content: string): Promise<void> {
  const handle = await open(tmp, 'w')
  try {
    await handle.writeFile(content, 'utf8')
    await handle.sync()
  } finally {
    await handle.close()
  }
  await rename(tmp, target)
}

function createFileSource(filePath: string): Source {
  return {
    getKey: () => filePath,
    async getBytes(offset, length) {
      const handle = await open(filePath, 'r')
      try {
        const buffer = new ArrayBuffer(length)
        const { bytesRead } = await handle.read(new Uint8Array(buffer), 0, length, offset)
        return { data: buffer.slice(0, bytesRead) }
      } finally {
        await handle.close()
      }
    }
  }
}

function headerInfoFromPmtilesHeader(header: {
  minZoom: number
  maxZoom: number
  tileType: number
  minLon: number
  minLat: number
  maxLon: number
  maxLat: number
}): PackHeaderInfo {
  const bounds =
    Number.isFinite(header.minLon) &&
    Number.isFinite(header.minLat) &&
    Number.isFinite(header.maxLon) &&
    Number.isFinite(header.maxLat) &&
    header.maxLat > header.minLat &&
    header.maxLon > header.minLon
      ? { north: header.maxLat, south: header.minLat, east: header.maxLon, west: header.minLon }
      : null
  return {
    minZoom: header.minZoom,
    maxZoom: header.maxZoom,
    bounds,
    tileType: header.tileType
  }
}

async function getArchive(filePath: string): Promise<PMTiles> {
  const info = await stat(filePath)
  const key = `${filePath}|${info.mtimeMs}|${info.size}`
  const cached = archiveCache.get(filePath)
  if (cached !== undefined && cached.key === key) return cached.archive
  const { PMTiles: PMTilesClass } = await import('pmtiles')
  const archive = new PMTilesClass(createFileSource(filePath))
  archiveCache.set(filePath, { key, archive })
  return archive
}

export async function validatePackHeader(filePath: string): Promise<PackHeaderValidation> {
  if (
    typeof filePath !== 'string' ||
    filePath.length === 0 ||
    filePath.includes('\0')
  ) {
    return { ok: false, error: ERROR_INVALID_SOURCE_PATH }
  }
  try {
    const info = await stat(filePath)
    if (!info.isFile()) return { ok: false, error: ERROR_INVALID_PACK }
    const archive = await getArchive(filePath)
    const header = await archive.getHeader()
    if (header.tileType !== 1) {
      return { ok: false, error: ERROR_UNSUPPORTED_TILE_TYPE }
    }
    return { ok: true, ...headerInfoFromPmtilesHeader(header) }
  } catch {
    return { ok: false, error: ERROR_INVALID_PACK }
  }
}

export async function listPacks(dataDir: string): Promise<PackListEntry[]> {
  const dir = packsDirForDataDir(dataDir)
  let names: string[]
  try {
    names = await readdir(dir)
  } catch (error) {
    if (isNotFound(error)) return []
    throw error
  }
  const index = await readIndexFile(dataDir)
  const entries: PackListEntry[] = []
  for (const name of names) {
    if (!name.toLowerCase().endsWith(PACK_FILE_EXTENSION)) continue
    const packId = name.slice(0, -PACK_FILE_EXTENSION.length)
    if (!isValidPackId(packId)) continue
    const filePath = join(dir, name)
    let info
    try {
      info = await stat(filePath)
    } catch {
      continue
    }
    if (!info.isFile()) continue
    const indexEntry = index.packs[packId]
    if (indexEntry !== undefined) {
      entries.push({
        packId,
        fileName: indexEntry.fileName,
        sizeBytes: info.size,
        mtime: info.mtimeMs,
        header: indexEntry.header
      })
      continue
    }
    const validation = await validatePackHeader(filePath)
    const header =
      validation.ok
        ? {
            minZoom: validation.minZoom,
            maxZoom: validation.maxZoom,
            bounds: validation.bounds,
            tileType: validation.tileType
          }
        : emptyPackHeader()
    entries.push({
      packId,
      fileName: `${packId}${PACK_FILE_EXTENSION}`,
      sizeBytes: info.size,
      mtime: info.mtimeMs,
      header
    })
  }
  entries.sort((a, b) => a.fileName.localeCompare(b.fileName) || a.packId.localeCompare(b.packId))
  return entries
}

export async function importPack(
  dataDir: string,
  sourceFilePath: string
): Promise<PackImportResult> {
  if (
    typeof sourceFilePath !== 'string' ||
    sourceFilePath.length === 0 ||
    sourceFilePath.includes('\0')
  ) {
    throw new RangeError(ERROR_INVALID_SOURCE_PATH)
  }
  if (extname(sourceFilePath).toLowerCase() !== PACK_FILE_EXTENSION) {
    throw new RangeError(ERROR_INVALID_EXTENSION)
  }
  const validation = await validatePackHeader(sourceFilePath)
  if (!validation.ok) {
    throw new RangeError(validation.error)
  }
  const header: PackHeaderInfo = {
    minZoom: validation.minZoom,
    maxZoom: validation.maxZoom,
    bounds: validation.bounds,
    tileType: validation.tileType
  }
  const sourceInfo = await stat(sourceFilePath)
  if (!sourceInfo.isFile()) throw new RangeError(ERROR_INVALID_SOURCE_PATH)

  const dir = packsDirForDataDir(dataDir)
  await mkdir(dir, { recursive: true })
  const packId = randomUUID()
  const destinationPath = resolvePackPath(dataDir, packId)
  const tmpPath = `${destinationPath}.tmp`
  try {
    await copyFile(sourceFilePath, tmpPath, fsConstants.COPYFILE_EXCL)
    await rename(tmpPath, destinationPath)
  } catch (error) {
    await rm(tmpPath, { force: true }).catch(() => undefined)
    throw error
  }

  const index = await readIndexFile(dataDir)
  index.packs[packId] = {
    fileName: basename(sourceFilePath),
    importedAt: new Date().toISOString(),
    sizeBytes: sourceInfo.size,
    header
  }
  try {
    await writeIndexFile(dataDir, index)
  } catch (error) {
    await rm(destinationPath, { force: true }).catch(() => undefined)
    archiveCache.delete(destinationPath)
    throw error
  }
  return { packId, copiedTo: destinationPath }
}

export async function deletePack(dataDir: string, packId: string): Promise<void> {
  if (!isValidPackId(packId)) throw new RangeError(ERROR_INVALID_PACK_ID)
  const filePath = resolvePackPath(dataDir, packId)
  try {
    await unlink(filePath)
  } catch (error) {
    if (!isNotFound(error)) throw error
  }
  archiveCache.delete(filePath)
  const index = await readIndexFile(dataDir)
  if (Object.prototype.hasOwnProperty.call(index.packs, packId)) {
    delete index.packs[packId]
    await writeIndexFile(dataDir, index)
  }
}

export async function getPackTile(
  dataDir: string,
  packId: string,
  z: number,
  x: number,
  y: number
): Promise<Uint8Array> {
  if (!isValidPackId(packId)) throw new RangeError(ERROR_INVALID_PACK_ID)
  if (
    !Number.isInteger(z) ||
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    z < 0 ||
    z > 26 ||
    x < 0 ||
    y < 0 ||
    x >= 1 << z ||
    y >= 1 << z
  ) {
    throw new RangeError(ERROR_INVALID_TILE)
  }
  const filePath = resolvePackPath(dataDir, packId)
  try {
    await stat(filePath)
  } catch (error) {
    if (isNotFound(error)) throw new RangeError(ERROR_NOT_FOUND, { cause: error })
    throw error
  }
  const archive = await getArchive(filePath)
  const tile = await archive.getZxy(z, x, y)
  if (tile === undefined) return new Uint8Array()
  return new Uint8Array(tile.data)
}
