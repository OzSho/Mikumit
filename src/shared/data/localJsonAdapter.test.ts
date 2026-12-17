import { afterEach, describe, expect, it, vi } from 'vitest'
import { chmod, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { LocalJsonAdapter } from './localJsonAdapter'
import { createEmptyProject } from './createEmptyProject'
import { SCHEMA_VERSION, type ProjectData } from '../domain/types'

const tempRoots: string[] = []
const isRoot = process.getuid?.() === 0

async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'shelter-m3-'))
  tempRoots.push(dir)
  return dir
}

function projectWithName(name: string): ProjectData {
  const project = createEmptyProject()
  project.meta.name = name
  return project
}

function projectWithGroup(): ProjectData {
  const project = createEmptyProject()
  project.meta.name = 'roundtrip'
  project.groups.push({
    id: 'g1',
    label: 'קבוצה',
    headcount: 12,
    location: { mapNodeId: 'm1', position: { x: 1.5, y: 2.5 } },
    createdAt: '2026-12-16T10:00:00.000Z',
    updatedAt: '2026-12-16T10:00:00.000Z'
  })
  return project
}

afterEach(async () => {
  vi.useRealTimers()
  const roots = tempRoots.splice(0)
  await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })))
})

describe('LocalJsonAdapter', () => {
  it('returns data null and migrated false on first load with no file', async () => {
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })

    const result = await adapter.loadAll()

    expect(result.data).toBeNull()
    expect(result.migrated).toBe(false)
    expect(result.location).toEqual({
      path: join(primaryDir, 'shelter-data.json'),
      isFallback: false
    })
  })

  it('round-trips ProjectData through saveAll and loadAll', async () => {
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })
    const data = projectWithGroup()
    const target = join(primaryDir, 'shelter-data.json')

    const saved = await adapter.saveAll(data)
    expect(saved.path).toBe(target)
    expect(saved.bytesWritten).toBeGreaterThan(0)
    expect(saved.backupPath).toBeUndefined()
    expect(saved.durationMs).toBeGreaterThanOrEqual(0)

    const loaded = await adapter.loadAll()
    expect(loaded.data).toEqual(data)
    expect(JSON.stringify(loaded.data)).toBe(JSON.stringify(data))
    expect(loaded.migrated).toBe(false)
    expect(loaded.location).toEqual({ path: target, isFallback: false })
  })

  it('creates missing parent directories for a nested fileName', async () => {
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const fileName = join('nested', 'place', 'shelter-data.json')
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir, fileName })
    const data = projectWithName('nested')

    const saved = await adapter.saveAll(data)
    const target = join(primaryDir, fileName)

    expect(saved.path).toBe(target)
    expect(JSON.parse(await readFile(target, 'utf8'))).toEqual(data)
    expect((await adapter.loadAll()).data).toEqual(data)
  })

  it('rotates backups by timestamp and keeps keepBackups files', async () => {
    vi.useFakeTimers()
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir, keepBackups: 3 })
    const target = join(primaryDir, 'shelter-data.json')

    for (let second = 0; second < 6; second += 1) {
      vi.setSystemTime(new Date(2026, 11, 16, 10, 0, second))
      const result = await adapter.saveAll(projectWithName(`v${second}`))
      if (second > 0) {
        expect(result.backupPath).toBe(
          `${target}.20261216-1000${String(second).padStart(2, '0')}.bak`
        )
      }
    }

    const backups = (await readdir(primaryDir)).filter((name) => name.endsWith('.bak')).sort()
    expect(backups).toEqual([
      'shelter-data.json.20261216-100003.bak',
      'shelter-data.json.20261216-100004.bak',
      'shelter-data.json.20261216-100005.bak'
    ])
    expect((await adapter.loadAll()).data).toEqual(projectWithName('v5'))
  })

  it('disambiguates same-second backups and prunes to 5 with 7 rapid saves', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 16, 10, 0, 0))
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })

    for (let i = 0; i < 7; i += 1) {
      await adapter.saveAll(projectWithName(`rapid-${i}`))
    }

    const names = await readdir(primaryDir)
    const backups = names.filter((name) => name.endsWith('.bak')).sort()
    expect(backups).toEqual([
      'shelter-data.json.20261216-100000-1.bak',
      'shelter-data.json.20261216-100000-2.bak',
      'shelter-data.json.20261216-100000-3.bak',
      'shelter-data.json.20261216-100000-4.bak',
      'shelter-data.json.20261216-100000-5.bak'
    ])
    expect((await adapter.loadAll()).data).toEqual(projectWithName('rapid-6'))
  })

  it.skipIf(isRoot)('falls back to fallbackDir when primaryDir is read-only', async () => {
    const root = await makeTempDir()
    const primaryDir = join(root, 'primary')
    const fallbackDir = join(root, 'fallback')
    await mkdir(primaryDir, { recursive: true })
    await mkdir(fallbackDir, { recursive: true })
    await chmod(primaryDir, 0o500)

    try {
      const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })
      const location = await adapter.getLocation()

      expect(location.isFallback).toBe(true)
      expect(location.path).toBe(join(fallbackDir, 'shelter-data.json'))
      expect(location.reason).toBeTruthy()
      expect(location.reason).toMatch(/EACCES|permission denied/)

      const data = projectWithName('fallback')
      const saved = await adapter.saveAll(data)
      expect(saved.path).toBe(join(fallbackDir, 'shelter-data.json'))

      const loaded = await adapter.loadAll()
      expect(loaded.data).toEqual(data)
      expect(loaded.location).toEqual(location)
      expect(await readdir(primaryDir)).toEqual([])
    } finally {
      await chmod(primaryDir, 0o700)
    }
  })

  it('refuses to load a file with a newer schemaVersion naming both versions', async () => {
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })
    const newer = projectWithName('newer')
    newer.schemaVersion = SCHEMA_VERSION + 1
    await writeFile(join(primaryDir, 'shelter-data.json'), JSON.stringify(newer), 'utf8')

    const error = await adapter.loadAll().then(
      () => null,
      (reason: unknown) => reason as Error
    )

    expect(error).toBeInstanceOf(Error)
    expect(error?.message).toContain(String(SCHEMA_VERSION + 1))
    expect(error?.message).toContain(String(SCHEMA_VERSION))
    expect(error?.message).toMatch(
      new RegExp(`schemaVersion ${SCHEMA_VERSION + 1}.*schemaVersion ${SCHEMA_VERSION}`)
    )
  })

  it('loads an older schemaVersion with the empty migration stub', async () => {
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })
    const older = projectWithName('older')
    older.schemaVersion = 0
    await writeFile(join(primaryDir, 'shelter-data.json'), JSON.stringify(older), 'utf8')

    const result = await adapter.loadAll()

    expect(result.data).toEqual(older)
    expect(result.migrated).toBe(false)
  })

  it('serializes two concurrent saveAll calls with the second file winning', async () => {
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })
    const first = projectWithName('first-concurrent')
    const second = projectWithName('second-concurrent')

    const results = await Promise.all([adapter.saveAll(first), adapter.saveAll(second)])
    expect(results[0].path).toBe(join(primaryDir, 'shelter-data.json'))
    expect(results[1].path).toBe(join(primaryDir, 'shelter-data.json'))

    const names = await readdir(primaryDir)
    expect(names.filter((name) => name.endsWith('.tmp'))).toEqual([])
    const stored = JSON.parse(await readFile(join(primaryDir, 'shelter-data.json'), 'utf8'))
    expect(stored).toEqual(second)
    expect((await adapter.loadAll()).data).toEqual(second)
  })

  it('ignores a stale corrupt .tmp file when loading', async () => {
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })
    const data = projectWithName('stable')
    await adapter.saveAll(data)
    await writeFile(join(primaryDir, 'shelter-data.json.tmp'), '{ torn', 'utf8')

    expect((await adapter.loadAll()).data).toEqual(data)
  })

  it('flush resolves after queued saves and saves enqueued while flushing complete', async () => {
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })
    const first = adapter.saveAll(projectWithName('first-flush'))
    const flushing = adapter.flush()
    const second = adapter.saveAll(projectWithName('second-flush'))

    await flushing
    const stored = JSON.parse(await readFile(join(primaryDir, 'shelter-data.json'), 'utf8'))
    expect(stored.meta.name).toBe('second-flush')
    await Promise.all([first, second])
  })

  it('rejects malformed JSON and files without a numeric schemaVersion', async () => {
    const primaryDir = await makeTempDir()
    const fallbackDir = await makeTempDir()
    const adapter = new LocalJsonAdapter({ primaryDir, fallbackDir })
    const target = join(primaryDir, 'shelter-data.json')

    await writeFile(target, '{ not json', 'utf8')
    await expect(adapter.loadAll()).rejects.toThrow(/Invalid JSON/)

    await writeFile(target, JSON.stringify({ meta: {} }), 'utf8')
    await expect(adapter.loadAll()).rejects.toThrow(/schemaVersion/)
  })
})
