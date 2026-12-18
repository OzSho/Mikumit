import { afterEach, describe, expect, it, vi } from 'vitest'
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exportPdfFile, type HiddenReportWindow, type PdfExporterDeps } from './pdfExporter'

const tempDirs: string[] = []

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })))
})

interface FakeWindowOptions {
  emitLoad?: boolean
  failLoad?: boolean
  fontsReject?: Error
  printResult?: Buffer
}

interface FakeWindow {
  win: HiddenReportWindow
  loadFile: ReturnType<typeof vi.fn>
  printToPDF: ReturnType<typeof vi.fn>
  executeJavaScript: ReturnType<typeof vi.fn>
  isDestroyed: () => boolean
}

function makeFakeWindow(options: FakeWindowOptions = {}): FakeWindow {
  const listeners = new Map<string, Set<(...args: unknown[]) => void>>()
  let destroyed = false
  const loadFile = vi.fn(async (filePath: string): Promise<void> => {
    void filePath
  })
  const printToPDF = vi.fn(async () => options.printResult ?? Buffer.from('%PDF-1.4\n'))
  const executeJavaScript = vi.fn(async () => {
    if (options.fontsReject !== undefined) throw options.fontsReject
    return true
  })
  const emit = (event: string, ...args: unknown[]): void => {
    const set = listeners.get(event)
    if (set === undefined) return
    for (const listener of [...set]) listener(...args)
  }

  const win: HiddenReportWindow = {
    webContents: {
      once: (event, listener) => {
        const set = listeners.get(event) ?? new Set()
        set.add(listener)
        listeners.set(event, set)
      },
      removeListener: (event, listener) => {
        listeners.get(event)?.delete(listener)
      },
      executeJavaScript,
      printToPDF
    },
    loadFile: async (filePath) => {
      await loadFile(filePath)
      if (options.failLoad === true) {
        queueMicrotask(() => emit('did-fail-load', {}, -6, 'ERR_FILE_NOT_FOUND'))
      } else if (options.emitLoad === true) {
        queueMicrotask(() => emit('did-finish-load'))
      }
    },
    isDestroyed: () => destroyed,
    destroy: () => {
      destroyed = true
    }
  }

  return {
    win,
    loadFile,
    printToPDF,
    executeJavaScript,
    isDestroyed: () => destroyed
  }
}

function makeDeps(
  tempDir: string,
  outDir: string,
  window: HiddenReportWindow,
  overrides: Partial<PdfExporterDeps> = {}
): PdfExporterDeps {
  return {
    getTempDir: () => tempDir,
    getDefaultSaveDir: () => outDir,
    randomId: () => 'fixed-id',
    writeFile: async (filePath, data, encoding) => {
      await writeFile(filePath, data, encoding)
    },
    removeFile: async (filePath) => {
      await rm(filePath, { force: true })
    },
    createHiddenWindow: () => window,
    showSaveDialog: async () => ({ canceled: false, filePath: join(outDir, 'out.pdf') }),
    loadTimeoutMs: 200,
    fontTimeoutMs: 200,
    ...overrides
  }
}

describe('exportPdfFile', () => {
  it('loads the temp HTML, waits fonts, prints A4 PDF, saves it, and cleans up', async () => {
    const tempDir = await makeTempDir('shelter-report-temp-')
    const outDir = await makeTempDir('shelter-report-out-')
    let loadedPath: string | null = null
    let loadedHtml = ''
    const fake = makeFakeWindow({ emitLoad: true })
    const originalLoadFile = fake.win.loadFile
    fake.win.loadFile = async (filePath) => {
      loadedPath = filePath
      loadedHtml = await readFile(filePath, 'utf8')
      await originalLoadFile(filePath)
    }

    let capturedDefaultPath = ''
    const deps = makeDeps(tempDir, outDir, fake.win, {
      showSaveDialog: async (defaultPath) => {
        capturedDefaultPath = defaultPath
        return { canceled: false, filePath: join(outDir, 'out.pdf') }
      }
    })

    const result = await exportPdfFile({
      html: '<html lang="he"><body>דוח</body></html>',
      suggestedName: 'shelter-x-2026-06-16.pdf',
      deps
    })

    expect(loadedPath).toBe(join(tempDir, 'shelter-report-fixed-id.html'))
    expect(loadedHtml).toContain('דוח')
    expect(fake.executeJavaScript).toHaveBeenCalledWith('document.fonts.ready.then(() => true)')
    expect(fake.printToPDF).toHaveBeenCalledWith({
      printBackground: true,
      preferCSSPageSize: true
    })
    expect(capturedDefaultPath).toBe(join(outDir, 'shelter-x-2026-06-16.pdf'))
    expect(result).toEqual({
      saved: true,
      path: join(outDir, 'out.pdf'),
      bytesWritten: Buffer.byteLength('%PDF-1.4\n')
    })
    expect(await readFile(join(outDir, 'out.pdf'), 'utf8')).toBe('%PDF-1.4\n')
    expect(fake.isDestroyed()).toBe(true)
    expect(await pathExists(join(tempDir, 'shelter-report-fixed-id.html'))).toBe(false)
  })

  it('returns saved:false on cancel and still destroys the window and temp file', async () => {
    const tempDir = await makeTempDir('shelter-report-temp-')
    const outDir = await makeTempDir('shelter-report-out-')
    const fake = makeFakeWindow({ emitLoad: true })
    const deps = makeDeps(tempDir, outDir, fake.win, {
      showSaveDialog: async () => ({ canceled: true })
    })

    const result = await exportPdfFile({
      html: '<html></html>',
      suggestedName: 'x.pdf',
      deps
    })

    expect(result).toEqual({ saved: false })
    expect(fake.isDestroyed()).toBe(true)
    expect(await pathExists(join(tempDir, 'shelter-report-fixed-id.html'))).toBe(false)
    expect(await pathExists(join(outDir, 'out.pdf'))).toBe(false)
  })

  it('rejects on did-finish-load timeout and cleans up', async () => {
    const tempDir = await makeTempDir('shelter-report-temp-')
    const outDir = await makeTempDir('shelter-report-out-')
    const fake = makeFakeWindow({ emitLoad: false })
    const deps = makeDeps(tempDir, outDir, fake.win, { loadTimeoutMs: 20 })

    await expect(
      exportPdfFile({ html: '<html></html>', suggestedName: 'x.pdf', deps })
    ).rejects.toThrow('reports:pdfLoadTimeout')
    expect(fake.isDestroyed()).toBe(true)
    expect(await pathExists(join(tempDir, 'shelter-report-fixed-id.html'))).toBe(false)
    expect(fake.printToPDF).not.toHaveBeenCalled()
  })

  it('rejects on did-fail-load and cleans up', async () => {
    const tempDir = await makeTempDir('shelter-report-temp-')
    const outDir = await makeTempDir('shelter-report-out-')
    const fake = makeFakeWindow({ emitLoad: false, failLoad: true })
    const deps = makeDeps(tempDir, outDir, fake.win)

    await expect(
      exportPdfFile({ html: '<html></html>', suggestedName: 'x.pdf', deps })
    ).rejects.toThrow('reports:pdfLoadFailed')
    expect(fake.isDestroyed()).toBe(true)
    expect(await pathExists(join(tempDir, 'shelter-report-fixed-id.html'))).toBe(false)
  })

  it('rejects with a clear error when document.fonts.ready rejects and cleans up', async () => {
    const tempDir = await makeTempDir('shelter-report-temp-')
    const outDir = await makeTempDir('shelter-report-out-')
    const fake = makeFakeWindow({
      emitLoad: true,
      fontsReject: new Error('font decode failed')
    })
    const deps = makeDeps(tempDir, outDir, fake.win)

    await expect(
      exportPdfFile({ html: '<html></html>', suggestedName: 'x.pdf', deps })
    ).rejects.toThrow(/reports:pdfFontsFailed/)
    expect(fake.isDestroyed()).toBe(true)
    expect(await pathExists(join(tempDir, 'shelter-report-fixed-id.html'))).toBe(false)
    expect(fake.printToPDF).not.toHaveBeenCalled()
  })
})
