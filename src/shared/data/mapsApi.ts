import type { RepositoryAdapter } from './adapter'
import type { ReportsApi } from '../reports/reportApi'
import type { ImportExportApi } from '../import/importApi'
import type { MapSourceApi } from './mapSourceApi'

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

export type ShelterApi = Omit<RepositoryAdapter, 'flush'> &
  MapsApi &
  AppLifecycleApi &
  ReportsApi &
  ImportExportApi &
  MapSourceApi
