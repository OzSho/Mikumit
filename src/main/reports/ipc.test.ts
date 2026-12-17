import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { BrowserWindow } from 'electron'
import {
  registerReportIpc,
  validateJsonExportPayload,
  validatePdfExportPayload
} from './ipc'

type IpcHandler = (...args: unknown[]) => unknown

const electronMock = vi.hoisted(() => {
  const owner = { id: 'owner-window' }
  return {
    owner,
    handlers: new Map<string, IpcHandler>(),
    fromWebContents: vi.fn(() => owner as unknown as BrowserWindow)
  }
})

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, listener: IpcHandler): void => {
      electronMock.handlers.set(channel, listener)
    }
  },
  BrowserWindow: {
    fromWebContents: electronMock.fromWebContents
  },
  app: {
    getPath: vi.fn(() => '/tmp')
  },
  dialog: {
    showSaveDialog: vi.fn()
  }
}))

beforeEach(() => {
  electronMock.handlers.clear()
  electronMock.fromWebContents.mockClear()
})

describe('validatePdfExportPayload', () => {
  it('accepts a valid html + pdf basename payload', () => {
    expect(() =>
      validatePdfExportPayload({
        html: '<html lang="he"><body>ok</body></html>',
        suggestedName: 'shelter-x-2026-06-16.pdf'
      })
    ).not.toThrow()
  })

  it('rejects malformed payloads', () => {
    expect(() => validatePdfExportPayload(null)).toThrow()
    expect(() => validatePdfExportPayload([])).toThrow()
    expect(() =>
      validatePdfExportPayload({ html: '<body>no html tag</body>', suggestedName: 'a.pdf' })
    ).toThrow()
    expect(() =>
      validatePdfExportPayload({ html: '<html></html>', suggestedName: 'a.json' })
    ).toThrow()
    expect(() =>
      validatePdfExportPayload({ html: '<html></html>', suggestedName: '../a.pdf' })
    ).toThrow()
    expect(() =>
      validatePdfExportPayload({ html: '<html></html>', suggestedName: 'dir/a.pdf' })
    ).toThrow()
    expect(() =>
      validatePdfExportPayload({ html: '<html></html>', suggestedName: '.pdf' })
    ).toThrow()
  })
})

describe('validateJsonExportPayload', () => {
  it('accepts an object data payload with a .json basename', () => {
    expect(() =>
      validateJsonExportPayload({
        data: { schemaVersion: 1 },
        suggestedName: 'project-x-2026-06-16.json'
      })
    ).not.toThrow()
  })

  it('rejects malformed payloads', () => {
    expect(() => validateJsonExportPayload(null)).toThrow()
    expect(() => validateJsonExportPayload({ data: null, suggestedName: 'a.json' })).toThrow()
    expect(() => validateJsonExportPayload({ data: [1], suggestedName: 'a.json' })).toThrow()
    expect(() =>
      validateJsonExportPayload({ data: {}, suggestedName: 'a.pdf' })
    ).toThrow()
    expect(() =>
      validateJsonExportPayload({ data: {}, suggestedName: 'sub/a.json' })
    ).toThrow()
  })
})

describe('registerReportIpc', () => {
  it('registers exactly the two report channels', () => {
    registerReportIpc()
    expect(Array.from(electronMock.handlers.keys()).sort()).toEqual([
      'reports:exportJson',
      'reports:exportPdf'
    ])
  })

  it('validates payloads and forwards to the injected exporters with the owner window', async () => {
    const exportPdf = vi.fn(async () => ({ saved: true, path: '/out/a.pdf', bytesWritten: 3 }))
    const exportJson = vi.fn(async () => ({ saved: false }))
    registerReportIpc({ exportPdf, exportJson })

    const pdfPayload = { html: '<html></html>', suggestedName: 'a.pdf' }
    const pdfHandler = electronMock.handlers.get('reports:exportPdf')!
    await expect(pdfHandler({ sender: {} }, pdfPayload)).resolves.toEqual({
      saved: true,
      path: '/out/a.pdf',
      bytesWritten: 3
    })
    expect(exportPdf).toHaveBeenCalledWith(pdfPayload, electronMock.owner)

    const jsonPayload = { data: { a: 1 }, suggestedName: 'a.json' }
    const jsonHandler = electronMock.handlers.get('reports:exportJson')!
    await expect(jsonHandler({ sender: {} }, jsonPayload)).resolves.toEqual({ saved: false })
    expect(exportJson).toHaveBeenCalledWith(jsonPayload, electronMock.owner)
  })

  it('rejects invalid payloads before calling exporters', () => {
    const exportPdf = vi.fn()
    const exportJson = vi.fn()
    registerReportIpc({ exportPdf, exportJson })

    const pdfHandler = electronMock.handlers.get('reports:exportPdf')!
    expect(() => pdfHandler({ sender: {} }, { html: 'nope', suggestedName: 'a.pdf' })).toThrow()
    expect(exportPdf).not.toHaveBeenCalled()

    const jsonHandler = electronMock.handlers.get('reports:exportJson')!
    expect(() => jsonHandler({ sender: {} }, { data: null, suggestedName: 'a.json' })).toThrow()
    expect(exportJson).not.toHaveBeenCalled()
  })
})
