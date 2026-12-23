import type { VectorBounds } from '../map/vector/geoFrame'

export const PACKS_DIR_NAME = 'packs'
export const PACKS_INDEX_FILE_NAME = 'index.json'
export const PACKS_INDEX_SCHEMA_VERSION = 1
export const PACK_FILE_EXTENSION = '.pmtiles'
export const PMTILES_TILE_TYPE_MVT = 1

const PACK_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface PackHeaderInfo {
  minZoom: number
  maxZoom: number
  bounds: VectorBounds | null
  tileType: number
}

export interface PackIndexEntry {
  fileName: string
  importedAt: string
  sizeBytes: number
  header: PackHeaderInfo
}

export interface PackListEntry {
  packId: string
  fileName: string
  sizeBytes: number
  mtime: number
  header: PackHeaderInfo
}

export interface PackImportResult {
  packId: string
  copiedTo: string
}

export function isValidPackId(value: unknown): value is string {
  return typeof value === 'string' && PACK_ID_PATTERN.test(value)
}

export function emptyPackHeader(): PackHeaderInfo {
  return { minZoom: 0, maxZoom: 0, bounds: null, tileType: 0 }
}
