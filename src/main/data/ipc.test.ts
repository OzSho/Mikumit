import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type {
  DataLocation,
  LoadResult,
  RepositoryAdapter,
  SaveResult
} from '../../shared/data/adapter'
import { createEmptyProject } from '../../shared/data/createEmptyProject'
import { writeMockPmtiles } from '../../shared/data/vectorPacksTestHelper'
import type { ImageStore } from './imageStore'
import {
  registerDataIpc,
  registerMapIpc,
  registerVectorPacksIpc,
  validateImportImageArg,
  validateMapSrcArg,
  validateSavePayload
} from './ipc'

type IpcHandler = (...args: unknown[]) => unknown

const electronMock = vi.hoisted(() => ({
  handlers: new Map<string, IpcHandler>(),
  fromWebContents: vi.fn(() => null),
  showOpenDialog: vi.fn()
}))

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, listener: IpcHandler): void => {
      electronMock.handlers.set(channel, listener)
    }
  },
  BrowserWindow: {
    fromWebContents: electronMock.fromWebContents
  },
  dialog: {
    showOpenDialog: electronMock.showOpenDialog
  }
}))

const location: DataLocation = {
  path: '/data/shelter-data.json',
  isFallback: false
}

const loadResult: LoadResult = {
  data: null,
  migrated: false,
  location
}

const saveResult: SaveResult = {
  path: location.path,
  bytesWritten: 42,
  durationMs: 1
}

function makeAdapter(): RepositoryAdapter & {
  loadAll: ReturnType<typeof vi.fn>
  saveAll: ReturnType<typeof vi.fn>
  getLocation: ReturnType<typeof vi.fn>
  flush: ReturnType<typeof vi.fn>
} {
  return {
    loadAll: vi.fn().mockResolvedValue(loadResult),
    saveAll: vi.fn().mockResolvedValue(saveResult),
    getLocation: vi.fn().mockResolvedValue(location),
    flush: vi.fn().mockResolvedValue(undefined)
  }
}

function makeImageStore(): ImageStore & {
  pickImageFile: ReturnType<typeof vi.fn>
  importImage: ReturnType<typeof vi.fn>
  readImageBytes: ReturnType<typeof vi.fn>
  deleteImage: ReturnType<typeof vi.fn>
} {
  return {
    pickImageFile: vi.fn().mockResolvedValue({
      tempPath: '/tmp/picked.png',
      widthPx: 10,
      heightPx: 20,
      previewDataUrl: 'data:image/png;base64,PREVIEW'
    }),
    importImage: vi.fn().mockResolvedValue({
      src: 'maps/123e4567-e89b-12d3-a456-426614174000.png'
    }),
    readImageBytes: vi.fn().mockResolvedValue(new Uint8Array([1, 2, 3])),
    deleteImage: vi.fn().mockResolvedValue(undefined)
  }
}

beforeEach(() => {
  electronMock.handlers.clear()
  electronMock.fromWebContents.mockClear()
  electronMock.fromWebContents.mockReturnValue(null)
  electronMock.showOpenDialog.mockReset()
})

describe('registerDataIpc', () => {
  it('registers exactly the three data channels', () => {
    registerDataIpc(makeAdapter())

    expect([...electronMock.handlers.keys()].sort()).toEqual([
      'data:getLocation',
      'data:loadAll',
      'data:saveAll'
    ])
  })

  it('delegates loadAll and getLocation to the adapter', async () => {
    const adapter = makeAdapter()
    registerDataIpc(adapter)

    expect(await electronMock.handlers.get('data:loadAll')?.({})).toEqual(loadResult)
    expect(await electronMock.handlers.get('data:getLocation')?.({})).toEqual(location)
    expect(adapter.loadAll).toHaveBeenCalledTimes(1)
    expect(adapter.getLocation).toHaveBeenCalledTimes(1)
  })

  it('validates and delegates saveAll', async () => {
    const adapter = makeAdapter()
    registerDataIpc(adapter)
    const data = createEmptyProject()

    expect(await electronMock.handlers.get('data:saveAll')?.({}, data)).toEqual(saveResult)
    expect(adapter.saveAll).toHaveBeenCalledWith(data)
  })

  it('rejects saveAll payloads that are not objects with a numeric schemaVersion', () => {
    const adapter = makeAdapter()
    registerDataIpc(adapter)
    const handler = electronMock.handlers.get('data:saveAll')
    const invalidPayloads: unknown[] = [
      null,
      undefined,
      'string',
      42,
      [],
      {},
      { schemaVersion: '1' },
      { schemaVersion: Number.NaN },
      { schemaVersion: Number.POSITIVE_INFINITY }
    ]

    for (const payload of invalidPayloads) {
      expect(() => handler?.({}, payload)).toThrow(/object with a numeric schemaVersion/)
    }
    expect(adapter.saveAll).not.toHaveBeenCalled()
  })
})

describe('validateSavePayload', () => {
  it('accepts an object with a finite numeric schemaVersion', () => {
    expect(() => validateSavePayload({ schemaVersion: 1 })).not.toThrow()
  })

  it('rejects null, arrays, and missing schemaVersion', () => {
    expect(() => validateSavePayload(null)).toThrow(/schemaVersion/)
    expect(() => validateSavePayload([])).toThrow(/schemaVersion/)
    expect(() => validateSavePayload({})).toThrow(/schemaVersion/)
  })
})

describe('registerMapIpc', () => {
  const validSrc = 'maps/123e4567-e89b-12d3-a456-426614174000.png'

  it('registers exactly the three map channels', () => {
    registerMapIpc(makeAdapter(), makeImageStore())

    expect([...electronMock.handlers.keys()].sort()).toEqual([
      'maps:importImage',
      'maps:pickImage',
      'maps:readImageBytes'
    ])
  })

  it('delegates pickImage with the sender window as dialog owner', async () => {
    const store = makeImageStore()
    registerMapIpc(makeAdapter(), store)
    const sender = { id: 7 }

    const result = await electronMock.handlers.get('maps:pickImage')?.({ sender })

    expect(electronMock.fromWebContents).toHaveBeenCalledWith(sender)
    expect(store.pickImageFile).toHaveBeenCalledWith(null)
    expect(result).toEqual({
      tempPath: '/tmp/picked.png',
      widthPx: 10,
      heightPx: 20,
      previewDataUrl: 'data:image/png;base64,PREVIEW'
    })
  })

  it('validates and delegates importImage', async () => {
    const store = makeImageStore()
    registerMapIpc(makeAdapter(), store)

    await expect(
      electronMock.handlers.get('maps:importImage')?.({}, '/tmp/photo.png')
    ).resolves.toEqual({ src: validSrc })
    expect(store.importImage).toHaveBeenCalledWith('/tmp/photo.png')
  })

  it('rejects invalid importImage arguments', () => {
    const store = makeImageStore()
    registerMapIpc(makeAdapter(), store)
    const handler = electronMock.handlers.get('maps:importImage')
    const invalidPayloads: unknown[] = [
      null,
      undefined,
      '',
      'relative.png',
      '/tmp/photo.gif',
      '/tmp/photo',
      '/tmp/photo\0.png',
      42
    ]

    for (const payload of invalidPayloads) {
      expect(() => handler?.({}, payload)).toThrow(/tempPath must be/)
    }
    expect(store.importImage).not.toHaveBeenCalled()
  })

  it('validates and delegates readImageBytes', async () => {
    const store = makeImageStore()
    registerMapIpc(makeAdapter(), store)

    const bytes = await electronMock.handlers.get('maps:readImageBytes')?.({}, validSrc)
    expect(store.readImageBytes).toHaveBeenCalledWith(validSrc)
    expect(bytes).toBeInstanceOf(Uint8Array)
    expect(Array.from(bytes as Uint8Array)).toEqual([1, 2, 3])
  })

  it('rejects invalid readImageBytes src arguments', () => {
    const store = makeImageStore()
    registerMapIpc(makeAdapter(), store)
    const handler = electronMock.handlers.get('maps:readImageBytes')
    const invalidPayloads: unknown[] = [
      null,
      undefined,
      '',
      '../escape.png',
      '/abs/maps/123e4567-e89b-12d3-a456-426614174000.png',
      'data/123e4567-e89b-12d3-a456-426614174000.png',
      'maps/123e4567-e89b-12d3-a456-426614174000.gif',
      'maps/not-a-uuid.png',
      42
    ]

    for (const payload of invalidPayloads) {
      expect(() => handler?.({}, payload)).toThrow(/maps\/<uuid>/)
    }
    expect(store.readImageBytes).not.toHaveBeenCalled()
  })
})

describe('map IPC validators', () => {
  it('accepts valid arguments', () => {
    expect(() => validateImportImageArg('/tmp/photo.jpeg')).not.toThrow()
    expect(() => validateMapSrcArg('maps/123e4567-e89b-12d3-a456-426614174000.webp')).not.toThrow()
  })

  it('rejects wrong types and bad paths', () => {
    expect(() => validateImportImageArg(42)).toThrow(/tempPath/)
    expect(() => validateImportImageArg('/tmp/photo.txt')).toThrow(/tempPath/)
    expect(() => validateMapSrcArg(42)).toThrow(/maps\/<uuid>/)
    expect(() => validateMapSrcArg('maps/123.png')).toThrow(/maps\/<uuid>/)
  })
})


describe('registerVectorPacksIpc', () => {
  async function withPackAdapter(
    run: (adapter: ReturnType<typeof makeAdapter>, dir: string) => Promise<void>
  ): Promise<void> {
    const dir = await mkdtemp(join(tmpdir(), 'shelter-packs-ipc-'))
    try {
      const adapter = makeAdapter()
      adapter.getLocation.mockResolvedValue({
        path: join(dir, 'shelter-data.json'),
        isFallback: false
      })
      await run(adapter, dir)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  }

  it('registers exactly the four pack channels', () => {
    registerVectorPacksIpc(makeAdapter())
    expect([...electronMock.handlers.keys()].sort()).toEqual([
      'packs:delete',
      'packs:getTile',
      'packs:list',
      'packs:pickAndImport'
    ])
  })

  it('lists packs from the data directory', async () => {
    await withPackAdapter(async (adapter, dir) => {
      registerVectorPacksIpc(adapter)
      const source = join(dir, 'picked.pmtiles')
      await writeMockPmtiles(source, { z: 17, x: 1, y: 2 })
      electronMock.showOpenDialog.mockResolvedValue({
        canceled: false,
        filePaths: [source]
      })
      const imported = await electronMock.handlers.get('packs:pickAndImport')?.(
        {},
        undefined
      )
      expect(imported).toMatchObject({ copiedTo: expect.stringContaining('.pmtiles') })

      const listed = await electronMock.handlers.get('packs:list')?.({})
      expect(listed).toMatchObject({
        packs: [
          {
            fileName: 'picked.pmtiles',
            header: { minZoom: 17, maxZoom: 17, tileType: 1 }
          }
        ]
      })
    })
  })

  it('returns null when the pack picker is cancelled', async () => {
    await withPackAdapter(async (adapter) => {
      registerVectorPacksIpc(adapter)
      electronMock.showOpenDialog.mockResolvedValue({ canceled: true, filePaths: [] })
      await expect(electronMock.handlers.get('packs:pickAndImport')?.({})).resolves.toBeNull()
    })
  })

  it('serves tile bytes via packs:getTile', async () => {
    await withPackAdapter(async (adapter, dir) => {
      registerVectorPacksIpc(adapter)
      const source = join(dir, 'tile.pmtiles')
      const tileBytes = new Uint8Array([4, 5, 6])
      await writeMockPmtiles(source, { z: 17, x: 1, y: 2, tileBytes })
      electronMock.showOpenDialog.mockResolvedValue({
        canceled: false,
        filePaths: [source]
      })
      const imported = (await electronMock.handlers.get('packs:pickAndImport')?.({})) as {
        packId: string
      }
      const result = await electronMock.handlers.get('packs:getTile')?.(
        {},
        imported.packId,
        17,
        1,
        2
      )
      expect(result).toMatchObject({ data: tileBytes })
      await expect(
        electronMock.handlers.get('packs:getTile')?.({}, 'bad-id', 17, 1, 2)
      ).rejects.toThrow(/packs\.invalidPackId/)
    })
  })

  it('blocks delete while a persisted map node references the pack', async () => {
    await withPackAdapter(async (adapter, dir) => {
      registerVectorPacksIpc(adapter)
      const source = join(dir, 'delete.pmtiles')
      await writeMockPmtiles(source)
      electronMock.showOpenDialog.mockResolvedValue({
        canceled: false,
        filePaths: [source]
      })
      const imported = (await electronMock.handlers.get('packs:pickAndImport')?.({})) as {
        packId: string
      }
      adapter.loadAll.mockResolvedValue({
        ...loadResult,
        data: {
          ...createEmptyProject(),
          mapNodes: [{ id: 'n1', vector: { packId: imported.packId } }]
        }
      })
      await expect(
        electronMock.handlers.get('packs:delete')?.({}, imported.packId)
      ).resolves.toEqual({ error: 'packs.inUse' })
    })
  })

  it('deletes an unreferenced pack', async () => {
    await withPackAdapter(async (adapter, dir) => {
      registerVectorPacksIpc(adapter)
      const source = join(dir, 'delete.pmtiles')
      await writeMockPmtiles(source)
      electronMock.showOpenDialog.mockResolvedValue({
        canceled: false,
        filePaths: [source]
      })
      const imported = (await electronMock.handlers.get('packs:pickAndImport')?.({})) as {
        packId: string
      }
      await expect(
        electronMock.handlers.get('packs:delete')?.({}, imported.packId)
      ).resolves.toEqual({ deleted: true })
      await expect(electronMock.handlers.get('packs:list')?.({})).resolves.toEqual({ packs: [] })
    })
  })
})
