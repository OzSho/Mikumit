import { join } from 'node:path'
import type { ReportExportResult } from '../../shared/reports/reportApi'

export interface ReportWebContentsLike {
  once(event: string, listener: (...args: unknown[]) => void): void
  removeListener(event: string, listener: (...args: unknown[]) => void): void
  executeJavaScript(code: string): Promise<unknown>
  printToPDF(options: {
    printBackground: boolean
    preferCSSPageSize: boolean
  }): Promise<Buffer>
}

export interface HiddenReportWindow {
  webContents: ReportWebContentsLike
  loadFile(filePath: string): Promise<void>
  isDestroyed(): boolean
  destroy(): void
}

export interface SaveDialogResultLike {
  canceled: boolean
  filePath?: string
}

export interface PdfExporterDeps {
  getTempDir: () => string
  getDefaultSaveDir: () => string
  randomId: () => string
  writeFile: (filePath: string, data: string | Buffer, encoding?: BufferEncoding) => Promise<void>
  removeFile: (filePath: string) => Promise<void>
  createHiddenWindow: () => HiddenReportWindow
  showSaveDialog: (defaultPath: string) => Promise<SaveDialogResultLike>
  loadTimeoutMs: number
  fontTimeoutMs: number
}

export interface PdfExportFileOptions {
  html: string
  suggestedName: string
  deps: PdfExporterDeps
}

const LOAD_TIMEOUT_ERROR = 'reports:pdfLoadTimeout'
const LOAD_FAILED_ERROR = 'reports:pdfLoadFailed'
const FONTS_TIMEOUT_ERROR = 'reports:pdfFontsTimeout'
const FONTS_FAILED_ERROR = 'reports:pdfFontsFailed'

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function waitForDocumentLoad(
  win: HiddenReportWindow,
  tempFile: string,
  timeoutMs: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false
    const cleanup = (): void => {
      clearTimeout(timer)
      win.webContents.removeListener('did-finish-load', onFinish)
      win.webContents.removeListener('did-fail-load', onFail)
    }
    const finish = (): void => {
      if (settled) return
      settled = true
      cleanup()
      resolve()
    }
    const fail = (error: Error): void => {
      if (settled) return
      settled = true
      cleanup()
      reject(error)
    }
    const onFinish = (): void => finish()
    const onFail = (...args: unknown[]): void => {
      const errorDescription =
        typeof args[2] === 'string' ? args[2] : 'unknown error'
      fail(new Error(`${LOAD_FAILED_ERROR}: ${errorDescription}`))
    }
    const timer = setTimeout(() => {
      fail(new Error(LOAD_TIMEOUT_ERROR))
    }, timeoutMs)

    win.webContents.once('did-finish-load', onFinish)
    win.webContents.once('did-fail-load', onFail)

    Promise.resolve(win.loadFile(tempFile)).catch((error: unknown) => {
      fail(new Error(`${LOAD_FAILED_ERROR}: ${describeError(error)}`))
    })
  })
}

function waitForFonts(win: HiddenReportWindow, timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      reject(new Error(FONTS_TIMEOUT_ERROR))
    }, timeoutMs)

    Promise.resolve(
      win.webContents.executeJavaScript('document.fonts.ready.then(() => true)')
    )
      .then(() => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve()
      })
      .catch((error: unknown) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        reject(new Error(`${FONTS_FAILED_ERROR}: ${describeError(error)}`))
      })
  })
}

export async function exportPdfFile(
  options: PdfExportFileOptions
): Promise<ReportExportResult> {
  const { html, suggestedName, deps } = options
  const tempFile = join(deps.getTempDir(), `shelter-report-${deps.randomId()}.html`)
  let win: HiddenReportWindow | null = null

  try {
    await deps.writeFile(tempFile, html, 'utf8')
    win = deps.createHiddenWindow()
    await waitForDocumentLoad(win, tempFile, deps.loadTimeoutMs)
    await waitForFonts(win, deps.fontTimeoutMs)

    const pdf = await win.webContents.printToPDF({
      printBackground: true,
      preferCSSPageSize: true
    })

    const defaultPath = join(deps.getDefaultSaveDir(), suggestedName)
    const dialogResult = await deps.showSaveDialog(defaultPath)
    if (dialogResult.canceled || dialogResult.filePath === undefined) {
      return { saved: false }
    }

    await deps.writeFile(dialogResult.filePath, pdf)
    return {
      saved: true,
      path: dialogResult.filePath,
      bytesWritten: pdf.length
    }
  } finally {
    if (win !== null && !win.isDestroyed()) {
      try {
        win.destroy()
      } catch (error) {
        console.error('[reports] failed to destroy hidden window:', error)
      }
    }
    try {
      await deps.removeFile(tempFile)
    } catch (error) {
      console.error('[reports] failed to remove temp file:', error)
    }
  }
}
