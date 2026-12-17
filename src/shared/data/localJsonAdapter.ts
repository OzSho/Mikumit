import {
  access,
  copyFile,
  mkdir,
  open,
  readFile,
  readdir,
  rename,
  rm,
  unlink,
  writeFile
} from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { SCHEMA_VERSION, type ProjectData } from '../domain/types'
import type { DataLocation, LoadResult, RepositoryAdapter, SaveResult } from './adapter'
import { DATA_FILE_NAME } from './dataFileName'

export interface LocalJsonAdapterOptions {
  primaryDir: string
  fallbackDir: string
  fileName?: string
  keepBackups?: number
}

interface Migration {
  from: number
  to: number
  migrate(data: ProjectData): ProjectData
}

// Migration stub. Pattern: add one entry per schema version step, e.g.
// { from: 1, to: 2, migrate: (data) => ({ ...data, schemaVersion: 2, ... }) }.
// SCHEMA_VERSION is currently 1, so no migrations exist yet.
const migrations: Migration[] = []

interface ResolvedLocation {
  location: DataLocation
  targetPath: string
  dir: string
}

function errnoCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code
    return typeof code === 'string' ? code : undefined
  }
  return undefined
}

function describeError(error: unknown): string {
  if (error instanceof Error) {
    const code = errnoCode(error)
    return code ? `${code}: ${error.message}` : error.message
  }
  return String(error)
}

function isNotFound(error: unknown): boolean {
  return errnoCode(error) === 'ENOENT'
}

async function ensureWritableDir(dir: string): Promise<void> {
  await mkdir(dir, { recursive: true })
  const probePath = join(
    dir,
    `.shelter-manager-write-probe-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`
  )
  await writeFile(probePath, '', 'utf8')
  await unlink(probePath)
}

function formatTimestamp(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0')
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '-',
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ].join('')
}

async function createBackupPath(targetPath: string): Promise<string> {
  const base = `${targetPath}.${formatTimestamp(new Date())}`
  let candidate = `${base}.bak`
  let suffix = 1
  while (await pathExists(candidate)) {
    candidate = `${base}-${suffix}.bak`
    suffix += 1
  }
  return candidate
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch (error) {
    return !isNotFound(error)
  }
}

interface ParsedBackup {
  name: string
  stamp: string
  suffix: number
}

function parseBackupName(targetPath: string, name: string): ParsedBackup | null {
  const prefix = `${basename(targetPath)}.`
  const suffix = '.bak'
  if (!name.startsWith(prefix) || !name.endsWith(suffix)) return null
  const middle = name.slice(prefix.length, -suffix.length)
  const match = /^(\d{8}-\d{6})(?:-(\d+))?$/.exec(middle)
  if (!match) return null
  return {
    name,
    stamp: match[1],
    suffix: match[2] === undefined ? 0 : Number(match[2])
  }
}

async function pruneBackups(targetPath: string, keepBackups: number): Promise<void> {
  const dir = dirname(targetPath)
  const entries = await readdir(dir)
  const backups = entries
    .map((name) => parseBackupName(targetPath, name))
    .filter((entry): entry is ParsedBackup => entry !== null)
    .sort((a, b) => a.stamp.localeCompare(b.stamp) || a.suffix - b.suffix)

  const excess = backups.length - Math.max(0, Math.trunc(keepBackups))
  for (let i = 0; i < excess; i += 1) {
    await unlink(join(dir, backups[i].name))
  }
}

function applyMigrations(data: ProjectData): { data: ProjectData; migrated: boolean } {
  let current = data
  let version = data.schemaVersion
  let migrated = false

  while (version < SCHEMA_VERSION) {
    const migration = migrations.find((candidate) => candidate.from === version)
    if (!migration) break
    if (migration.to <= version) {
      throw new Error(
        `Invalid migration step from schemaVersion ${migration.from} to ${migration.to}`
      )
    }
    const next = migration.migrate(current)
    current = { ...next, schemaVersion: migration.to }
    version = migration.to
    migrated = true
  }

  return { data: current, migrated }
}

export class LocalJsonAdapter implements RepositoryAdapter {
  private readonly primaryDir: string
  private readonly fallbackDir: string
  private readonly fileName: string
  private readonly keepBackups: number
  private locationPromise: Promise<ResolvedLocation> | null = null
  private queue: Promise<void> = Promise.resolve()

  constructor(options: LocalJsonAdapterOptions) {
    this.primaryDir = options.primaryDir
    this.fallbackDir = options.fallbackDir
    this.fileName = options.fileName ?? DATA_FILE_NAME
    this.keepBackups = options.keepBackups ?? 5
  }

  async getLocation(): Promise<DataLocation> {
    const resolved = await this.resolveLocation()
    return { ...resolved.location }
  }

  async loadAll(): Promise<LoadResult> {
    const resolved = await this.resolveLocation()
    let raw: string

    try {
      raw = await readFile(resolved.targetPath, 'utf8')
    } catch (error) {
      if (isNotFound(error)) {
        return { data: null, migrated: false, location: { ...resolved.location } }
      }
      throw error
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch (error) {
      throw new Error(`Invalid JSON in ${resolved.targetPath}: ${describeError(error)}`, {
        cause: error
      })
    }

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed) ||
      typeof (parsed as { schemaVersion?: unknown }).schemaVersion !== 'number' ||
      !Number.isFinite((parsed as { schemaVersion: number }).schemaVersion)
    ) {
      throw new Error(`Invalid data file ${resolved.targetPath}: missing numeric schemaVersion`)
    }

    const fileVersion = (parsed as { schemaVersion: number }).schemaVersion
    if (fileVersion > SCHEMA_VERSION) {
      throw new Error(
        `Cannot load ${resolved.targetPath}: file schemaVersion ${fileVersion} is newer than supported schemaVersion ${SCHEMA_VERSION}`
      )
    }

    let data = parsed as ProjectData
    let migrated = false
    if (fileVersion < SCHEMA_VERSION) {
      const outcome = applyMigrations(data)
      data = outcome.data
      migrated = outcome.migrated
    }

    return { data, migrated, location: { ...resolved.location } }
  }

  saveAll(data: ProjectData): Promise<SaveResult> {
    const run = (): Promise<SaveResult> => this.runSave(data)
    const next = this.queue.then(run, run)
    this.queue = next.then(
      () => undefined,
      () => undefined
    )
    return next
  }

  async flush(): Promise<void> {
    while (true) {
      const current = this.queue
      await current
      if (current === this.queue) return
    }
  }

  private resolveLocation(): Promise<ResolvedLocation> {
    if (this.locationPromise === null) {
      this.locationPromise = this.probeLocation()
    }
    return this.locationPromise
  }

  private async probeLocation(): Promise<ResolvedLocation> {
    const primaryTarget = join(this.primaryDir, this.fileName)
    const primaryFileDir = dirname(primaryTarget)

    try {
      await ensureWritableDir(primaryFileDir)
      return {
        location: { path: primaryTarget, isFallback: false },
        targetPath: primaryTarget,
        dir: primaryFileDir
      }
    } catch (primaryError) {
      const primaryReason = describeError(primaryError)
      const fallbackTarget = join(this.fallbackDir, this.fileName)
      const fallbackFileDir = dirname(fallbackTarget)

      try {
        await ensureWritableDir(fallbackFileDir)
      } catch (fallbackError) {
        throw new Error(
          `No writable data directory. primary (${this.primaryDir}): ${primaryReason}; fallback (${this.fallbackDir}): ${describeError(fallbackError)}`,
          { cause: fallbackError }
        )
      }

      return {
        location: {
          path: fallbackTarget,
          isFallback: true,
          reason: primaryReason
        },
        targetPath: fallbackTarget,
        dir: fallbackFileDir
      }
    }
  }

  private async runSave(data: ProjectData): Promise<SaveResult> {
    const startedAt = Date.now()
    const resolved = await this.resolveLocation()
    const targetPath = resolved.targetPath
    const dir = resolved.dir
    const tmpPath = `${targetPath}.tmp`
    const json = JSON.stringify(data, null, 2)
    const bytesWritten = new TextEncoder().encode(json).byteLength

    await mkdir(dir, { recursive: true })

    // Crash-safety sequence: write tmp + fsync -> copyFile(data, backup) ->
    // rename(tmp, data) -> prune. The backup must be a copy, not a rename of
    // the old data file: renaming <data> away would leave no <data> at all if
    // the process dies before rename(tmp, data), whereas copyFile keeps the
    // old <data> valid throughout the whole sequence.
    let backupPath: string | undefined
    try {
      const handle = await open(tmpPath, 'w')
      try {
        await handle.writeFile(json, 'utf8')
        await handle.sync()
      } finally {
        await handle.close()
      }

      if (await pathExists(targetPath)) {
        backupPath = await createBackupPath(targetPath)
        await copyFile(targetPath, backupPath)
      }

      await rename(tmpPath, targetPath)
    } catch (error) {
      await rm(tmpPath, { force: true }).catch(() => {})
      throw error
    }

    if (backupPath !== undefined) {
      await pruneBackups(targetPath, this.keepBackups)
    }

    return {
      path: targetPath,
      bytesWritten,
      ...(backupPath !== undefined ? { backupPath } : {}),
      durationMs: Date.now() - startedAt
    }
  }
}
