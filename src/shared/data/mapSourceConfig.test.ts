import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  MAP_SOURCE_FILE_NAME,
  readMapSourceConfig,
  validateMapSourceConfig,
  writeMapSourceConfig,
  type MapSourceConfig
} from './mapSourceConfig'

const tempRoots: string[] = []

async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'shelter-map-source-'))
  tempRoots.push(dir)
  return dir
}

function validConfig(overrides: Partial<MapSourceConfig> = {}): MapSourceConfig {
  return {
    schemaVersion: 1,
    serverUrl: 'https://myserver/api/raster/v1/wmts',
    layer: 'my-layer',
    token: 'secret-token',
    ...overrides
  }
}

afterEach(async () => {
  const roots = tempRoots.splice(0)
  await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })))
})

describe('validateMapSourceConfig', () => {
  it('accepts a valid config and trims serverUrl/layer', () => {
    const result = validateMapSourceConfig({
      schemaVersion: 1,
      serverUrl: '  https://myserver/api/raster/v1/wmts  ',
      layer: ' my-layer ',
      token: 'secret-token'
    })
    expect(result).toEqual({
      ok: true,
      config: {
        schemaVersion: 1,
        serverUrl: 'https://myserver/api/raster/v1/wmts',
        layer: 'my-layer',
        token: 'secret-token'
      }
    })
  })

  it('rejects non-objects and wrong schemaVersion', () => {
    expect(validateMapSourceConfig(null)).toEqual({ ok: false, errors: ['config.invalid'] })
    expect(validateMapSourceConfig([])).toEqual({ ok: false, errors: ['config.invalid'] })
    expect(validateMapSourceConfig('x')).toEqual({ ok: false, errors: ['config.invalid'] })
    expect(validateMapSourceConfig({ ...validConfig(), schemaVersion: 2 })).toEqual({
      ok: false,
      errors: ['schemaVersion.invalid']
    })
  })

  it('rejects bad server URLs', () => {
    for (const serverUrl of ['', 'ftp://host/path', 'myserver/path', 'https://bad host/path', 7]) {
      const result = validateMapSourceConfig({ ...validConfig(), serverUrl })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors).toContain('serverUrl.invalid')
    }
  })

  it('rejects empty layer and token', () => {
    expect(validateMapSourceConfig({ ...validConfig(), layer: '   ' })).toEqual({
      ok: false,
      errors: ['layer.empty']
    })
    expect(validateMapSourceConfig({ ...validConfig(), token: '' })).toEqual({
      ok: false,
      errors: ['token.empty']
    })
    expect(validateMapSourceConfig({ ...validConfig(), token: 12 })).toEqual({
      ok: false,
      errors: ['token.empty']
    })
  })

  it('never echoes the token value in errors', () => {
    const result = validateMapSourceConfig({
      schemaVersion: 1,
      serverUrl: 'ftp://bad',
      layer: '',
      token: 'super-secret-value'
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.join(',')).not.toContain('super-secret-value')
  })
})

describe('readMapSourceConfig / writeMapSourceConfig', () => {
  it('returns null when map-source.json is missing', async () => {
    const dir = await makeTempDir()
    await expect(readMapSourceConfig(dir)).resolves.toBeNull()
  })

  it('round-trips the config and writes pretty JSON with a trailing newline', async () => {
    const dir = await makeTempDir()
    const config = validConfig()
    const result = await writeMapSourceConfig(dir, config)
    const expectedPath = join(dir, MAP_SOURCE_FILE_NAME)

    expect(result).toEqual({ path: expectedPath })
    await expect(readMapSourceConfig(dir)).resolves.toEqual(config)

    const raw = await readFile(expectedPath, 'utf8')
    expect(raw.endsWith('\n')).toBe(true)
    expect(JSON.parse(raw)).toEqual(config)
  })

  it('writes mode 0600 on POSIX systems', async () => {
    if (process.platform === 'win32') return
    const dir = await makeTempDir()
    const { path } = await writeMapSourceConfig(dir, validConfig())
    const info = await stat(path)
    expect(info.mode & 0o777).toBe(0o600)
  })

  it('overwrites atomically and leaves no temp file', async () => {
    const dir = await makeTempDir()
    await writeMapSourceConfig(dir, validConfig())
    await writeMapSourceConfig(dir, validConfig({ layer: 'second-layer', token: 'other' }))

    await expect(readMapSourceConfig(dir)).resolves.toEqual(
      validConfig({ layer: 'second-layer', token: 'other' })
    )
    const entries = await readdir(dir)
    expect(entries).toEqual([MAP_SOURCE_FILE_NAME])
  })

  it('rejects invalid config on write', async () => {
    const dir = await makeTempDir()
    await expect(
      writeMapSourceConfig(dir, validConfig({ serverUrl: 'not-a-url' }))
    ).rejects.toThrow(/mapSource\.invalidConfig/)
  })

  it('throws a clear error on corrupt JSON without leaking file content', async () => {
    const dir = await makeTempDir()
    const path = join(dir, MAP_SOURCE_FILE_NAME)
    await writeFile(path, '{"token":"leaked-secret-token", broken', 'utf8')

    await expect(readMapSourceConfig(dir)).rejects.toThrow(/Invalid JSON/)
    await expect(readMapSourceConfig(dir)).rejects.not.toThrow(/leaked-secret-token/)
  })

  it('throws a clear error on invalid shape on disk without leaking values', async () => {
    const dir = await makeTempDir()
    const path = join(dir, MAP_SOURCE_FILE_NAME)
    await writeFile(
      path,
      JSON.stringify({ schemaVersion: 1, serverUrl: 'ftp://x', layer: '', token: 'disk-secret' }),
      'utf8'
    )

    await expect(readMapSourceConfig(dir)).rejects.toThrow(
      /Invalid map-source config .*serverUrl\.invalid, layer\.empty/
    )
    await expect(readMapSourceConfig(dir)).rejects.not.toThrow(/disk-secret/)
  })
})
