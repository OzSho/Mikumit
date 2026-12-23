import type { RepositoryAdapter } from './adapter'
import type { ReportsApi } from '../reports/reportApi'
import type { ImportExportApi } from '../import/importApi'
import type { PackImportResult, PackListEntry } from './vectorPacksTypes'

export interface PickImageResult {
  tempPath: string
  widthPx: number
  heightPx: number
  previewDataUrl: string
}

export interface ImportImageResult {
  src: string
}

export interface MapsApi {
  pickImage(): Promise<PickImageResult | null>
  importImage(tempPath: string): Promise<ImportImageResult>
  readImageBytes(src: string): Promise<Uint8Array>
}

export interface AppLifecycleApi {
  onAppClosing(callback: () => void): () => void
}

export interface VectorPacksApi {
  listPacks(): Promise<{ packs: PackListEntry[] }>
  pickAndImportPack(): Promise<PackImportResult | null>
  deletePack(packId: string): Promise<{ deleted: true } | { error: string }>
  getPackTile(packId: string, z: number, x: number, y: number): Promise<{ data: Uint8Array }>
}

export interface GlyphApi {
  getGlyphRange(fontstack: string, range: string): Promise<{ data: Uint8Array }>
}

export type ShelterApi = Omit<RepositoryAdapter, 'flush'> &
  MapsApi &
  AppLifecycleApi &
  ReportsApi &
  ImportExportApi &
  VectorPacksApi &
  GlyphApi
