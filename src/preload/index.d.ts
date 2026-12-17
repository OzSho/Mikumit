import { ElectronAPI } from '@electron-toolkit/preload'
import type { ShelterApi } from '../shared/data/mapsApi'

declare global {
  interface Window {
    electron: ElectronAPI
    api: unknown
    shelterApi: ShelterApi
  }
}
