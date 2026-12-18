import { randomUUID } from 'node:crypto'
import { rm, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import type {
  ReportExportJsonPayload,
  ReportExportPdfPayload,
  ReportExportResult
} from '../../shared/reports/reportApi'
import { exportJsonFile } from './jsonExporter'
import { exportPdfFile, type PdfExporterDeps, type ReportWebContentsLike } from './pdfExporter'

const PDF_EXTENSION = '.pdf'
const JSON_EXTENSION = '.json'

const ERROR_PDF_PAYLOAD =
  'reports:exportPdf payload must be { html: string containing "<html", suggestedName: string ending in ".pdf" }'
const ERROR_JSON_PAYLOAD =
  'reports:exportJson payload must be { data: object, suggestedName: string ending in ".json" }'
const ERROR_SUGGESTED_NAME =
  'suggestedName must be a non-empty basename with the expected extension'

export interface ReportIpcDeps {
  exportPdf: (
    payload: ReportExportPdfPayload,
    owner: BrowserWindow | null
  ) => Promise<ReportExportResult>
  exportJson: (
    payload: ReportExportJsonPayload,
    owner: BrowserWindow | null
  ) => Promise<ReportExportResult>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasUnsafeNameChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code <= 0x1f || value[i] === '/' || value[i] === '\\') return true
  }
  return false
}

function isSafeSuggestedName(value: unknown, extension: string): value is string {
  if (typeof value !== 'string') return false
  if (value.length <= extension.length || !value.endsWith(extension)) return false
  if (hasUnsafeNameChar(value)) return false
  if (value === '.' || value === '..') return false
  return basename(value) === value
}

export function validatePdfExportPayload(
  payload: unknown
): asserts payload is ReportExportPdfPayload {
  if (!isRecord(payload)) throw new Error(ERROR_PDF_PAYLOAD)
  const { html, suggestedName } = payload
  if (typeof html !== 'string' || !html.includes('<html')) {
    throw new Error(ERROR_PDF_PAYLOAD)
  }
  if (!isSafeSuggestedName(suggestedName, PDF_EXTENSION)) {
    throw new Error(`${ERROR_PDF_PAYLOAD}: ${ERROR_SUGGESTED_NAME}`)
  }
}

export function validateJsonExportPayload(
  payload: unknown
): asserts payload is ReportExportJsonPayload {
  if (!isRecord(payload)) throw new Error(ERROR_JSON_PAYLOAD)
  const { data, suggestedName } = payload
  if (!isRecord(data)) throw new Error(ERROR_JSON_PAYLOAD)
  if (!isSafeSuggestedName(suggestedName, JSON_EXTENSION)) {
    throw new Error(`${ERROR_JSON_PAYLOAD}: ${ERROR_SUGGESTED_NAME}`)
  }
}

function showSaveDialog(
  owner: BrowserWindow | null,
  defaultPath: string,
  filterName: string,
  extension: string
): Promise<{ canceled: boolean; filePath?: string }> {
  const options = {
    defaultPath,
    filters: [{ name: filterName, extensions: [extension] }]
  }
  return owner !== null ? dialog.showSaveDialog(owner, options) : dialog.showSaveDialog(options)
}

function createElectronPdfDeps(owner: BrowserWindow | null): PdfExporterDeps {
  return {
    getTempDir: () => app.getPath('temp'),
    getDefaultSaveDir: () => app.getPath('downloads'),
    randomId: () => randomUUID(),
    writeFile: (filePath, data, encoding) =>
      encoding === undefined ? writeFile(filePath, data) : writeFile(filePath, data, encoding),
    removeFile: (filePath) => rm(filePath, { force: true }),
    createHiddenWindow: () => {
      const hidden = new BrowserWindow({
        show: false,
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true
        }
      })
      return {
        webContents: hidden.webContents as unknown as ReportWebContentsLike,
        loadFile: (filePath) => hidden.loadFile(filePath),
        isDestroyed: () => hidden.isDestroyed(),
        destroy: () => hidden.destroy()
      }
    },
    showSaveDialog: (defaultPath) => showSaveDialog(owner, defaultPath, 'PDF', 'pdf'),
    loadTimeoutMs: 10_000,
    fontTimeoutMs: 10_000
  }
}

const defaultDeps: ReportIpcDeps = {
  exportPdf: (payload, owner) =>
    exportPdfFile({
      html: payload.html,
      suggestedName: payload.suggestedName,
      deps: createElectronPdfDeps(owner)
    }),
  exportJson: (payload, owner) =>
    exportJsonFile({
      data: payload.data,
      suggestedName: payload.suggestedName,
      deps: {
        getDefaultSaveDir: () => app.getPath('downloads'),
        writeFile: (filePath, data) => writeFile(filePath, data, 'utf8'),
        showSaveDialog: (defaultPath) => showSaveDialog(owner, defaultPath, 'JSON', 'json')
      }
    })
}

export function registerReportIpc(deps: Partial<ReportIpcDeps> = {}): void {
  const resolved: ReportIpcDeps = { ...defaultDeps, ...deps }

  ipcMain.handle('reports:exportPdf', (event, payload: unknown) => {
    validatePdfExportPayload(payload)
    const owner = BrowserWindow.fromWebContents(event.sender)
    return resolved.exportPdf(payload, owner)
  })
  ipcMain.handle('reports:exportJson', (event, payload: unknown) => {
    validateJsonExportPayload(payload)
    const owner = BrowserWindow.fromWebContents(event.sender)
    return resolved.exportJson(payload, owner)
  })
}
