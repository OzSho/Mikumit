import { chmod, mkdir, open, readFile, rename } from 'node:fs/promises'
import { join } from 'node:path'
import {
  MAP_SOURCE_FILE_NAME,
  validateMapSourceConfig,
  type MapSourceConfig
} from './mapSourceSchema'

export {
  MAP_SOURCE_FILE_NAME,
  MAP_SOURCE_SCHEMA_VERSION,
  validateMapSourceConfig,
  type MapSourceConfig,
  type MapSourceValidationResult
} from './mapSourceSchema'

function isNotFound(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'ENOENT'
  )
}

function mapSourcePath(dir: string): string {
  return join(dir, MAP_SOURCE_FILE_NAME)
}

export async function readMapSourceConfig(dir: string): Promise<MapSourceConfig | null> {
  const path = mapSourcePath(dir)
  let raw: string
  try {
    raw = await readFile(path, 'utf8')
  } catch (error) {
    if (isNotFound(error)) return null
    throw error
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    // Do not include parser details or file content: the file may hold a token.
    throw new Error(`Invalid JSON in ${path}`)
  }

  const validation = validateMapSourceConfig(parsed)
  if (!validation.ok) {
    throw new Error(`Invalid map-source config in ${path}: ${validation.errors.join(', ')}`)
  }
  return validation.config
}

export async function writeMapSourceConfig(
  dir: string,
  config: MapSourceConfig
): Promise<{ path: string }> {
  const validation = validateMapSourceConfig(config)
  if (!validation.ok) {
    throw new RangeError('mapSource.invalidConfig')
  }

  const path = mapSourcePath(dir)
  const tmpPath = `${path}.tmp`
  const json = `${JSON.stringify(validation.config, null, 2)}\n`

  await mkdir(dir, { recursive: true })

  const handle = await open(tmpPath, 'w', 0o600)
  try {
    await handle.writeFile(json, 'utf8')
    await handle.sync()
  } finally {
    await handle.close()
  }

  await rename(tmpPath, path)
  // Best effort: Windows ignores POSIX modes. Keep the token file owner-only.
  await chmod(path, 0o600).catch(() => undefined)

  return { path }
}
