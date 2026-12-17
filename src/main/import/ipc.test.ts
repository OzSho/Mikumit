import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import type { OpenDialogOptions } from 'electron'
import { createEmptyProject } from '../../shared/data/createEmptyProject'
import {
  registerImportIpc,
  registerProjectFolderExportIpc,
  validateApplyImagesPayload,
  validateExportProjectFolderPayload,
  type ImportIpcAdapter
} from './ipc'

type IpcHandler = (...args: unknown[]) => unknown

const owner = { id: 'owner-window' }

const electronMock = vi.hoisted(() => ({
  handlers: new Map<string, IpcHandler>(),
  fromWebContents: vi.fn(),
  showOpenDialog: vi.fn(),
  showMessageBox: vi.fn()
}))

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, listener: IpcHandler): void => {
      electronMock.handlers.set(channel, listener)
    }
  },
  BrowserWindow: {
    fromWebContents: (...args: unknown[]) => electronMock.fromWebContents(...args)
  },
  dialog: {
    showOpenDialog: (...args: unknown[]) => electronMock.showOpenDialog(...args),
    showMessageBox: (...args: unknown[]) => electronMock.showMessageBox(...args)
  }
}))

let tempRoot = ''

function makeAdapter(dataFilePath: string): ImportIpcAdapter & {
  getLocation: ReturnType<typeof vi.fn>
} {
  return {
    getLocation: vi.fn().mockResolvedValue({ path: dataFilePath, isFallback: false })
  } as unknown as ImportIpcAdapter & { getLocation: ReturnType<typeof vi.fn> }
}

async function writeFileAt(filePath: string, content: string | Uint8Array): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true })
  await writeFile(filePath, content)
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

beforeEach(async () => {
  electronMock.handlers.clear()
  electronMock.fromWebContents.mockReset()
  electronMock.fromWebContents.mockReturnValue(null)
  electronMock.showOpenDialog.mockReset()
  electronMock.showMessageBox.mockReset()
  tempRoot = await mkdtemp(join(tmpdir(), 'mikomit-import-ipc-'))
})

afterEach(async () => {
  await rm(tempRoot, { recursive: true, force: true })
})

describe('registerImportIpc', () => {
  it('registers exactly the six import channels', () => {
    registerImportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))

    expect([...electronMock.handlers.keys()].sort()).toEqual([
      'import:applyImages',
      'import:listFolderFiles',
      'import:listLocalMaps',
      'import:openFolder',
      'import:openJsonFile',
      'import:readJsonFile'
    ])
  })
})

describe('import:openJsonFile and import:openFolder', () => {
  it('opens a JSON picker and returns only the selected path', async () => {
    registerImportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))
    electronMock.fromWebContents.mockReturnValue(owner)
    electronMock.showOpenDialog.mockResolvedValueOnce({
      canceled: false,
      filePaths: ['/tmp/project.json']
    })

    const handler = electronMock.handlers.get('import:openJsonFile')!
    await expect(handler({ sender: {} })).resolves.toEqual({ path: '/tmp/project.json' })

    expect(electronMock.fromWebContents).toHaveBeenCalledWith({})
    const [dialogOwner, options] = electronMock.showOpenDialog.mock.calls[0] as [
      unknown,
      OpenDialogOptions
    ]
    expect(dialogOwner).toBe(owner)
    expect(options.properties).toEqual(['openFile'])
    expect(options.filters?.[0].extensions).toEqual(['json'])
  })

  it('returns null when the JSON picker is cancelled', async () => {
    registerImportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))
    electronMock.showOpenDialog.mockResolvedValueOnce({ canceled: true, filePaths: [] })

    const handler = electronMock.handlers.get('import:openJsonFile')!
    await expect(handler({ sender: {} })).resolves.toBeNull()
  })

  it('opens a folder picker and returns null on cancel', async () => {
    registerImportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))
    electronMock.showOpenDialog.mockResolvedValueOnce({
      canceled: false,
      filePaths: ['/tmp/project-folder']
    })

    const handler = electronMock.handlers.get('import:openFolder')!
    await expect(handler({ sender: {} })).resolves.toEqual({ path: '/tmp/project-folder' })
    const options = electronMock.showOpenDialog.mock.calls[0][0] as OpenDialogOptions
    expect(options.properties).toEqual(['openDirectory'])

    electronMock.showOpenDialog.mockResolvedValueOnce({ canceled: true, filePaths: [] })
    await expect(handler({ sender: {} })).resolves.toBeNull()
  })
})

describe('import:readJsonFile', () => {
  it('reads UTF-8 file contents', async () => {
    const filePath = join(tempRoot, 'project.json')
    const content = JSON.stringify({ schemaVersion: 1, name: 'פרויקט' })
    await writeFileAt(filePath, content)
    registerImportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))
    const handler = electronMock.handlers.get('import:readJsonFile')!

    await expect(handler({}, filePath)).resolves.toEqual({ content })
  })

  it('rejects non-string, relative, empty, and NUL path arguments', () => {
    registerImportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))
    const handler = electronMock.handlers.get('import:readJsonFile')!

    for (const invalid of [null, undefined, 42, '', 'relative.json', '/tmp/a\0.json']) {
      expect(() => handler({}, invalid)).toThrow(/non-empty absolute path/)
    }
  })

  it('rejects when the file does not exist', async () => {
    registerImportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))
    const handler = electronMock.handlers.get('import:readJsonFile')!
    await expect(handler({}, join(tempRoot, 'missing.json'))).rejects.toThrow()
  })
})

describe('import:listFolderFiles', () => {
  it('reads shelter-data.json and lists only image files with their total bytes', async () => {
    const folder = join(tempRoot, 'bundle')
    const dataJson = JSON.stringify({ schemaVersion: 1 })
    await writeFileAt(join(folder, 'shelter-data.json'), dataJson)
    await writeFileAt(join(folder, 'maps', 'a.png'), '1234')
    await writeFileAt(join(folder, 'maps', 'b.jpg'), '123456')
    await writeFileAt(join(folder, 'maps', 'stray.txt'), 'ignored')
    await writeFileAt(join(folder, 'maps', 'c.png.bak'), 'ignored')
    await writeFileAt(join(folder, 'maps', 'nested', 'd.png'), 'ignored-dir')
    registerImportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))
    const handler = electronMock.handlers.get('import:listFolderFiles')!

    await expect(handler({}, folder)).resolves.toEqual({
      dataJson,
      mapsFiles: ['a.png', 'b.jpg'],
      totalMapsBytes: 10
    })
  })

  it('returns dataJson null and empty maps when files are missing', async () => {
    const folder = join(tempRoot, 'empty-bundle')
    await mkdir(folder, { recursive: true })
    registerImportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))
    const handler = electronMock.handlers.get('import:listFolderFiles')!

    await expect(handler({}, folder)).resolves.toEqual({
      dataJson: null,
      mapsFiles: [],
      totalMapsBytes: 0
    })
  })

  it('rejects invalid folder path arguments', () => {
    registerImportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))
    const handler = electronMock.handlers.get('import:listFolderFiles')!

    for (const invalid of [null, 12, '', 'folder', '/tmp/folder\0']) {
      expect(() => handler({}, invalid)).toThrow(/non-empty absolute path/)
    }
  })
})

describe('import:listLocalMaps', () => {
  it('returns sorted bare image filenames from the local data maps directory', async () => {
    const dataPath = join(tempRoot, 'data', 'shelter-data.json')
    await writeFileAt(join(tempRoot, 'data', 'maps', 'b.png'), '1')
    await writeFileAt(join(tempRoot, 'data', 'maps', 'a.webp'), '2')
    await writeFileAt(join(tempRoot, 'data', 'maps', 'stray.txt'), '3')
    registerImportIpc(makeAdapter(dataPath))
    const handler = electronMock.handlers.get('import:listLocalMaps')!

    await expect(handler({})).resolves.toEqual({ mapsFiles: ['a.webp', 'b.png'] })
  })

  it('returns an empty list when the maps directory is missing', async () => {
    registerImportIpc(makeAdapter(join(tempRoot, 'no-data', 'shelter-data.json')))
    const handler = electronMock.handlers.get('import:listLocalMaps')!

    await expect(handler({})).resolves.toEqual({ mapsFiles: [] })
  })
})

describe('import:applyImages', () => {
  it('deletes listed local files and copies incoming map files', async () => {
    const dataPath = join(tempRoot, 'data', 'shelter-data.json')
    await writeFileAt(join(tempRoot, 'data', 'maps', 'old.png'), 'old')
    await writeFileAt(join(tempRoot, 'data', 'maps', 'keep.png'), 'keep')
    const folder = join(tempRoot, 'bundle')
    await writeFileAt(join(folder, 'maps', 'new-a.png'), 'A')
    await writeFileAt(join(folder, 'maps', 'new-b.png'), 'B')
    registerImportIpc(makeAdapter(dataPath))
    const handler = electronMock.handlers.get('import:applyImages')!

    const result = await handler(
      {},
      {
        folderPath: folder,
        copyPlan: { toCopy: ['new-a.png', 'new-b.png'], toDelete: ['old.png'] }
      }
    )

    expect(result).toEqual({ copied: 2, deleted: 1, errors: [] })
    expect(await readFile(join(tempRoot, 'data', 'maps', 'new-a.png'), 'utf8')).toBe('A')
    expect(await readFile(join(tempRoot, 'data', 'maps', 'new-b.png'), 'utf8')).toBe('B')
    expect(await exists(join(tempRoot, 'data', 'maps', 'old.png'))).toBe(false)
    expect(await exists(join(tempRoot, 'data', 'maps', 'keep.png'))).toBe(true)
  })

  it('skips missing source files and reports errors without throwing', async () => {
    const dataPath = join(tempRoot, 'data', 'shelter-data.json')
    const folder = join(tempRoot, 'bundle')
    await writeFileAt(join(folder, 'maps', 'present.png'), 'P')
    registerImportIpc(makeAdapter(dataPath))
    const handler = electronMock.handlers.get('import:applyImages')!

    const result = (await handler(
      {},
      {
        folderPath: folder,
        copyPlan: { toCopy: ['present.png', 'missing.png'], toDelete: [] }
      }
    )) as { copied: number; deleted: number; errors: string[] }

    expect(result.copied).toBe(1)
    expect(result.deleted).toBe(0)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toContain('missing.png')
    expect(await exists(join(tempRoot, 'data', 'maps', 'present.png'))).toBe(true)
    expect(await exists(join(tempRoot, 'data', 'maps', 'missing.png'))).toBe(false)
  })

  it('rejects path traversal and non-bare copy plan entries', async () => {
    const folder = join(tempRoot, 'bundle')
    const dataPath = join(tempRoot, 'data', 'shelter-data.json')
    registerImportIpc(makeAdapter(dataPath))
    const handler = electronMock.handlers.get('import:applyImages')!
    const invalidNames = [
      '../evil.png',
      '/abs.png',
      'sub/x.png',
      'sub\\x.png',
      '.',
      '..',
      'x.txt',
      '',
      '/tmp/a\0.png',
      42,
      null
    ]

    for (const bad of invalidNames) {
      expect(() =>
        handler(
          {},
          { folderPath: folder, copyPlan: { toCopy: [bad], toDelete: [] } }
        )
      ).toThrow(/bare image filename/)
      expect(() =>
        handler(
          {},
          { folderPath: folder, copyPlan: { toCopy: [], toDelete: [bad] } }
        )
      ).toThrow(/bare image filename/)
    }
  })

  it('rejects malformed payloads and folder paths', () => {
    registerImportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))
    const handler = electronMock.handlers.get('import:applyImages')!

    for (const invalid of [null, undefined, {}, { folderPath: 'relative', copyPlan: { toCopy: [], toDelete: [] } }]) {
      expect(() => handler({}, invalid)).toThrow()
    }
    expect(() =>
      handler({}, { folderPath: '/tmp/f', copyPlan: null })
    ).toThrow(/copyPlan/)
    expect(() =>
      handler({}, { folderPath: '/tmp/f', copyPlan: { toCopy: 'x.png', toDelete: [] } })
    ).toThrow(/array of filenames/)
  })

  it('validateApplyImagesPayload returns without throwing for valid payload', () => {
    expect(() =>
      validateApplyImagesPayload({
        folderPath: '/tmp/f',
        copyPlan: { toCopy: ['a.png'], toDelete: ['b.jpg'] }
      })
    ).not.toThrow()
  })
})

describe('reports:exportProjectFolder', () => {
  const validData = createEmptyProject()

  it('registers exactly the export-project-folder channel', () => {
    registerProjectFolderExportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))
    expect([...electronMock.handlers.keys()]).toEqual(['reports:exportProjectFolder'])
  })

  it('writes shelter-data.json and copies maps excluding .bak files', async () => {
    const dataPath = join(tempRoot, 'data', 'shelter-data.json')
    await writeFileAt(join(tempRoot, 'data', 'maps', 'new.png'), 'NEW')
    await writeFileAt(join(tempRoot, 'data', 'maps', 'new.png.bak'), 'BAK1')
    await writeFileAt(join(tempRoot, 'data', 'maps', 'new.bak.png'), 'BAK2')
    const chosen = join(tempRoot, 'export')
    await mkdir(chosen, { recursive: true })
    registerProjectFolderExportIpc(makeAdapter(dataPath))
    electronMock.showOpenDialog.mockResolvedValueOnce({
      canceled: false,
      filePaths: [chosen]
    })
    const handler = electronMock.handlers.get('reports:exportProjectFolder')!

    const result = await handler({ sender: {} }, { data: validData })

    expect(result).toEqual({ saved: true, folderPath: chosen, filesCopied: 1 })
    expect(await readFile(join(chosen, 'shelter-data.json'), 'utf8')).toBe(
      `${JSON.stringify(validData, null, 2)}\n`
    )
    expect(await readFile(join(chosen, 'maps', 'new.png'), 'utf8')).toBe('NEW')
    expect(await exists(join(chosen, 'maps', 'new.png.bak'))).toBe(false)
    expect(await exists(join(chosen, 'maps', 'new.bak.png'))).toBe(false)
    expect(electronMock.showMessageBox).not.toHaveBeenCalled()
  })

  it('confirms overwrite and replaces existing data and maps as a clean snapshot', async () => {
    const dataPath = join(tempRoot, 'data', 'shelter-data.json')
    await writeFileAt(join(tempRoot, 'data', 'maps', 'new.png'), 'NEW')
    const chosen = join(tempRoot, 'export')
    await writeFileAt(join(chosen, 'shelter-data.json'), 'OLD-DATA')
    await writeFileAt(join(chosen, 'maps', 'stale.png'), 'STALE')
    registerProjectFolderExportIpc(makeAdapter(dataPath))
    electronMock.showOpenDialog.mockResolvedValueOnce({
      canceled: false,
      filePaths: [chosen]
    })
    electronMock.showMessageBox.mockResolvedValueOnce({ response: 0 })
    const handler = electronMock.handlers.get('reports:exportProjectFolder')!

    const result = await handler({ sender: {} }, { data: validData })

    expect(result).toEqual({ saved: true, folderPath: chosen, filesCopied: 1 })
    expect(electronMock.showMessageBox).toHaveBeenCalledTimes(1)
    const options = electronMock.showMessageBox.mock.calls[0][0] as {
      buttons: string[]
      type: string
    }
    expect(options.buttons).toEqual(['החלפה', 'ביטול'])
    expect(options.type).toBe('warning')
    expect(await readFile(join(chosen, 'shelter-data.json'), 'utf8')).toBe(
      `${JSON.stringify(validData, null, 2)}\n`
    )
    expect(await exists(join(chosen, 'maps', 'stale.png'))).toBe(false)
    expect(await readFile(join(chosen, 'maps', 'new.png'), 'utf8')).toBe('NEW')
  })

  it('leaves the target folder untouched when overwrite is cancelled', async () => {
    const dataPath = join(tempRoot, 'data', 'shelter-data.json')
    await writeFileAt(join(tempRoot, 'data', 'maps', 'new.png'), 'NEW')
    const chosen = join(tempRoot, 'export')
    await writeFileAt(join(chosen, 'shelter-data.json'), 'OLD-DATA')
    await writeFileAt(join(chosen, 'maps', 'stale.png'), 'STALE')
    registerProjectFolderExportIpc(makeAdapter(dataPath))
    electronMock.showOpenDialog.mockResolvedValueOnce({
      canceled: false,
      filePaths: [chosen]
    })
    electronMock.showMessageBox.mockResolvedValueOnce({ response: 1 })
    const handler = electronMock.handlers.get('reports:exportProjectFolder')!

    await expect(handler({ sender: {} }, { data: validData })).resolves.toEqual({ saved: false })
    expect(await readFile(join(chosen, 'shelter-data.json'), 'utf8')).toBe('OLD-DATA')
    expect(await readFile(join(chosen, 'maps', 'stale.png'), 'utf8')).toBe('STALE')
  })

  it('returns saved false with no error when the folder picker is cancelled', async () => {
    registerProjectFolderExportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))
    electronMock.showOpenDialog.mockResolvedValueOnce({ canceled: true, filePaths: [] })
    const handler = electronMock.handlers.get('reports:exportProjectFolder')!

    await expect(handler({ sender: {} }, { data: validData })).resolves.toEqual({ saved: false })
    expect(electronMock.showMessageBox).not.toHaveBeenCalled()
  })

  it('returns saved false with an error when a file operation fails', async () => {
    const chosen = join(tempRoot, 'export')
    await mkdir(chosen, { recursive: true })
    const adapter = makeAdapter(join(tempRoot, 'data', 'shelter-data.json'))
    adapter.getLocation.mockRejectedValueOnce(new Error('location failed'))
    registerProjectFolderExportIpc(adapter)
    electronMock.showOpenDialog.mockResolvedValueOnce({
      canceled: false,
      filePaths: [chosen]
    })
    const handler = electronMock.handlers.get('reports:exportProjectFolder')!

    const result = (await handler({ sender: {} }, { data: validData })) as {
      saved: boolean
      error?: string
    }
    expect(result.saved).toBe(false)
    expect(result.error).toContain('location failed')
  })

  it('writes data with filesCopied 0 when the current maps directory does not exist', async () => {
    const chosen = join(tempRoot, 'export')
    await mkdir(chosen, { recursive: true })
    registerProjectFolderExportIpc(
      makeAdapter(join(tempRoot, 'no-maps-data', 'shelter-data.json'))
    )
    electronMock.showOpenDialog.mockResolvedValueOnce({
      canceled: false,
      filePaths: [chosen]
    })
    const handler = electronMock.handlers.get('reports:exportProjectFolder')!

    await expect(handler({ sender: {} }, { data: validData })).resolves.toEqual({
      saved: true,
      folderPath: chosen,
      filesCopied: 0
    })
    expect(await exists(join(chosen, 'maps'))).toBe(false)
  })

  it('rejects malformed export payloads', () => {
    registerProjectFolderExportIpc(makeAdapter(join(tempRoot, 'data', 'shelter-data.json')))
    const handler = electronMock.handlers.get('reports:exportProjectFolder')!

    for (const invalid of [null, undefined, {}, { data: null }, { data: [] }]) {
      expect(() => handler({}, invalid)).toThrow(/payload/)
    }
    expect(() =>
      handler({}, { data: { schemaVersion: '1' } })
    ).toThrow(/numeric schemaVersion/)
    expect(() =>
      validateExportProjectFolderPayload({ data: { schemaVersion: 1 } })
    ).not.toThrow()
  })
})
