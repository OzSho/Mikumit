import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import type { FileHandle } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { LocalJsonAdapter } from './localJsonAdapter'
import { createEmptyProject } from './createEmptyProject'
import type { ProjectData } from '../domain/types'

interface FsEvent {
  op: string
  path?: string
  from?: string
  to?: string
}

const fsState = vi.hoisted(() => ({
  events: [] as FsEvent[],
  renameFailure: null as Error | null,
  renameHook: null as ((from: string, to: string) => Promise<void>) | null
}))

vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>()
  return {
    ...actual,
    open: async (path: string, flags?: string | number, mode?: number): Promise<FileHandle> => {
      fsState.events.push({ op: 'open', path: String(path) })
      const handle = await actual.open(path, flags ?? 'r', mode)
      const originalSync = handle.sync.bind(handle)
      handle.sync = async (): Promise<void> => {
        fsState.events.push({ op: 'sync', path: String(path) })
        await originalSync()
      }
      return handle
    },
    copyFile: async (src: string, dest: string): Promise<void> => {
      fsState.events.push({ op: 'copyFile', from: src, to: dest })
      await actual.copyFile(src, dest)
    },
    rename: async (from: string, to: string): Promise<void> => {
      fsState.events.push({ op: 'rename', from, to })
      if (fsState.renameFailure) {
        const failure = fsState.renameFailure
        fsState.renameFailure = null
        throw failure
      }
      if (fsState.renameHook) {
        await fsState.renameHook(from, to)
      }
      await actual.rename(from, to)
    }
  }
})

const tempRoots: string[] = []

async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'shelter-m3-atomic-'))
  tempRoots.push(dir)
  return dir
}

function projectWithName(name: string): ProjectData {
  const project = createEmptyProject()
  project.meta.name = name
  return project
}

beforeEach(() => {
  fsState.events.length = 0
  fsState.renameFailure = null
  fsState.renameHook = null
})

afterEach(async () => {
  const roots = tempRoots.splice(0)
  await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })))
})

describe('LocalJsonAdapter atomic write', () => {
  it('writes <data>.tmp, syncs, then renames over <data>', async () => {
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })
    const target = join(primaryDir, 'shelter-data.json')
    const data = projectWithName('atomic')

    const result = await adapter.saveAll(data)

    expect(result.path).toBe(target)
    expect(fsState.events.map((event) => event.op)).toEqual(['open', 'sync', 'rename'])
    expect(fsState.events[0].path).toBe(`${target}.tmp`)
    expect(fsState.events[2]).toEqual({ op: 'rename', from: `${target}.tmp`, to: target })
    expect(dirname(fsState.events[2].from as string)).toBe(dirname(target))
    expect(await readdir(primaryDir)).toEqual(['shelter-data.json'])
    expect(JSON.parse(await readFile(target, 'utf8'))).toEqual(data)
  })

  it('leaves the old file valid when rename fails mid-write', async () => {
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })
    const target = join(primaryDir, 'shelter-data.json')
    const v1 = projectWithName('v1')
    const v2 = projectWithName('v2')
    await adapter.saveAll(v1)
    fsState.events.length = 0
    fsState.renameFailure = new Error('simulated crash before rename')

    await expect(adapter.saveAll(v2)).rejects.toThrow('simulated crash before rename')

    const renames = fsState.events.filter((event) => event.op === 'rename')
    expect(renames).toEqual([{ op: 'rename', from: `${target}.tmp`, to: target }])
    expect(dirname(renames[0].from as string)).toBe(dirname(target))

    const raw = await readFile(target, 'utf8')
    expect(JSON.parse(raw)).toEqual(v1)
    const loaded = await adapter.loadAll()
    expect(loaded.data).toEqual(v1)
    expect(loaded.migrated).toBe(false)

    const names = await readdir(primaryDir)
    expect(names.filter((name) => name.endsWith('.tmp'))).toEqual([])

    const v3 = projectWithName('v3')
    await adapter.saveAll(v3)
    expect((await adapter.loadAll()).data).toEqual(v3)
  })

  it('keeps data and .bak at previous content when rename fails after backup copy', async () => {
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })
    const target = join(primaryDir, 'shelter-data.json')
    const v1 = projectWithName('v1')
    const v2 = projectWithName('v2')
    await adapter.saveAll(v1)
    fsState.events.length = 0
    fsState.renameFailure = new Error('simulated crash after backup')

    await expect(adapter.saveAll(v2)).rejects.toThrow('simulated crash after backup')

    const ops = fsState.events.map((event) => event.op)
    expect(ops.indexOf('sync')).toBeLessThan(ops.indexOf('rename'))
    expect(ops.indexOf('copyFile')).toBeGreaterThanOrEqual(0)
    expect(ops.indexOf('copyFile')).toBeLessThan(ops.indexOf('rename'))

    const stored = JSON.parse(await readFile(target, 'utf8'))
    expect(stored).toEqual(v1)

    const names = await readdir(primaryDir)
    const backups = names.filter((name) => name.endsWith('.bak'))
    expect(backups).toHaveLength(1)
    expect(backups[0]).toMatch(/^shelter-data\.json\.\d{8}-\d{6}\.bak$/)
    const backupContent = JSON.parse(await readFile(join(primaryDir, backups[0]), 'utf8'))
    expect(backupContent).toEqual(v1)

    const loaded = await adapter.loadAll()
    expect(loaded.data).toEqual(v1)
  })

  it('serializes concurrent saves so the second does not write until the first renames', async () => {
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })
    const target = join(primaryDir, 'shelter-data.json')
    const first = projectWithName('first')
    const second = projectWithName('second')

    let releaseFirstRename!: () => void
    const firstRenameGate = new Promise<void>((resolve) => {
      releaseFirstRename = resolve
    })
    let markFirstRenameStarted!: () => void
    const firstRenameStarted = new Promise<void>((resolve) => {
      markFirstRenameStarted = resolve
    })
    let renameCount = 0
    fsState.renameHook = async () => {
      renameCount += 1
      if (renameCount === 1) {
        markFirstRenameStarted()
        await firstRenameGate
      }
    }

    const firstSave = adapter.saveAll(first)
    const secondSave = adapter.saveAll(second)

    await firstRenameStarted
    expect(fsState.events.filter((event) => event.op === 'open')).toHaveLength(1)
    expect(fsState.events.filter((event) => event.op === 'sync')).toHaveLength(1)
    expect(fsState.events.filter((event) => event.op === 'rename')).toHaveLength(1)

    releaseFirstRename()
    const [firstResult, secondResult] = await Promise.all([firstSave, secondSave])

    expect(firstResult.path).toBe(target)
    expect(secondResult.path).toBe(target)
    expect(fsState.events.filter((event) => event.op === 'open')).toHaveLength(2)
    expect(fsState.events.filter((event) => event.op === 'rename')).toHaveLength(2)
    expect(JSON.parse(await readFile(target, 'utf8'))).toEqual(second)
    expect((await adapter.loadAll()).data).toEqual(second)
    const names = await readdir(primaryDir)
    expect(names.filter((name) => name.endsWith('.tmp'))).toEqual([])
  })
})
