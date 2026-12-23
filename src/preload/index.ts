import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { ShelterApi } from '../shared/data/mapsApi'
import type {
  ImportApplyImagesPayload,
  ExportProjectFolderPayload
} from '../shared/import/importApi'
import type { ReportExportJsonPayload, ReportExportPdfPayload } from '../shared/reports/reportApi'

// Custom APIs for renderer
const api = {}

const shelterApi: ShelterApi = {
  loadAll: () => ipcRenderer.invoke('data:loadAll'),
  saveAll: (data) => ipcRenderer.invoke('data:saveAll', data),
  getLocation: () => ipcRenderer.invoke('data:getLocation'),
  pickImage: () => ipcRenderer.invoke('maps:pickImage'),
  importImage: (tempPath) => ipcRenderer.invoke('maps:importImage', tempPath),
  readImageBytes: (src) => ipcRenderer.invoke('maps:readImageBytes', src),
  listPacks: () => ipcRenderer.invoke('packs:list'),
  pickAndImportPack: () => ipcRenderer.invoke('packs:pickAndImport'),
  deletePack: (packId: string) => ipcRenderer.invoke('packs:delete', packId),
  getPackTile: (packId: string, z: number, x: number, y: number) =>
    ipcRenderer.invoke('packs:getTile', packId, z, x, y),
  getGlyphRange: (fontstack: string, range: string) =>
    ipcRenderer.invoke('glyphs:getRange', fontstack, range),
  exportPdf: (payload: ReportExportPdfPayload) => ipcRenderer.invoke('reports:exportPdf', payload),
  exportJson: (payload: ReportExportJsonPayload) =>
    ipcRenderer.invoke('reports:exportJson', payload),
  openImportJsonFile: () => ipcRenderer.invoke('import:openJsonFile'),
  openImportFolder: () => ipcRenderer.invoke('import:openFolder'),
  readImportJsonFile: (path: string) => ipcRenderer.invoke('import:readJsonFile', path),
  listImportFolderFiles: (folderPath: string) =>
    ipcRenderer.invoke('import:listFolderFiles', folderPath),
  listLocalMaps: () => ipcRenderer.invoke('import:listLocalMaps'),
  applyImportImages: (payload: ImportApplyImagesPayload) =>
    ipcRenderer.invoke('import:applyImages', payload),
  exportProjectFolder: (payload: ExportProjectFolderPayload) =>
    ipcRenderer.invoke('reports:exportProjectFolder', payload),
  onAppClosing: (callback) => {
    const listener = (): void => callback()
    ipcRenderer.on('app:closing', listener)
    return () => {
      ipcRenderer.removeListener('app:closing', listener)
    }
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
    contextBridge.exposeInMainWorld('shelterApi', shelterApi)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
  // @ts-ignore (define in dts)
  window.shelterApi = shelterApi
}
