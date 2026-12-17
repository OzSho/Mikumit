import { describe, expect, it, vi } from 'vitest'
import { exportJsonFile } from './jsonExporter'

describe('exportJsonFile', () => {
  it('writes pretty JSON to the chosen path and reports bytes', async () => {
    const writes: Array<{ filePath: string; data: string }> = []
    let capturedDefault = ''
    const showSaveDialog = vi.fn(async (defaultPath: string) => {
      capturedDefault = defaultPath
      return { canceled: false, filePath: '/out/report.json' }
    })
    const deps = {
      getDefaultSaveDir: () => '/base',
      writeFile: async (filePath: string, data: string) => {
        writes.push({ filePath, data })
      },
      showSaveDialog
    }

    const data = { kind: 'shelter', schemaVersion: 1, nested: { label: 'מקלט' } }
    const result = await exportJsonFile({
      data,
      suggestedName: 'shelter-x-2026-06-16.json',
      deps
    })

    expect(capturedDefault).toBe('/base/shelter-x-2026-06-16.json')
    expect(writes).toHaveLength(1)
    expect(writes[0].filePath).toBe('/out/report.json')
    expect(writes[0].data.endsWith('\n')).toBe(true)
    expect(writes[0].data).toContain('\n  "kind": "shelter"')
    expect(JSON.parse(writes[0].data)).toEqual(data)
    expect(result).toEqual({
      saved: true,
      path: '/out/report.json',
      bytesWritten: Buffer.byteLength(writes[0].data, 'utf8')
    })
  })

  it('returns saved:false on cancel without writing', async () => {
    const writeFile = vi.fn(async () => {})
    const result = await exportJsonFile({
      data: { a: 1 },
      suggestedName: 'x.json',
      deps: {
        getDefaultSaveDir: () => '/base',
        writeFile,
        showSaveDialog: async () => ({ canceled: true })
      }
    })

    expect(result).toEqual({ saved: false })
    expect(writeFile).not.toHaveBeenCalled()
  })
})
