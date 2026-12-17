import type { ProjectData } from '../domain/types'

export interface ImportPathResult {
  path: string
}

export interface ImportReadJsonResult {
  content: string
}

export interface ImportFolderListing {
  dataJson: string | null
  mapsFiles: string[]
  totalMapsBytes: number
}

export interface ImportLocalMapsResult {
  mapsFiles: string[]
}

export interface ImportImageCopyPlanPayload {
  toCopy: string[]
  toDelete: string[]
}

export interface ImportApplyImagesPayload {
  folderPath: string
  copyPlan: ImportImageCopyPlanPayload
}

export interface ImportApplyImagesResult {
  copied: number
  deleted: number
  errors: string[]
}

export interface ExportProjectFolderPayload {
  data: ProjectData
}

export type ExportProjectFolderResult =
  | { saved: true; folderPath: string; filesCopied: number }
  | { saved: false; error?: string }

export interface ImportExportApi {
  openImportJsonFile(): Promise<ImportPathResult | null>
  openImportFolder(): Promise<ImportPathResult | null>
  readImportJsonFile(path: string): Promise<ImportReadJsonResult>
  listImportFolderFiles(folderPath: string): Promise<ImportFolderListing>
  listLocalMaps(): Promise<ImportLocalMapsResult>
  applyImportImages(payload: ImportApplyImagesPayload): Promise<ImportApplyImagesResult>
  exportProjectFolder(payload: ExportProjectFolderPayload): Promise<ExportProjectFolderResult>
}
