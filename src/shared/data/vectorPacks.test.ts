import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  PACKS_DIR_NAME,
  PACKS_INDEX_FILE_NAME,
  deletePack,
  getPackTile,
  importPack,
  isHeaderInfo,
  listPacks,
  resolvePackPath,
  validatePackHeader
} from './vectorPacks'
import { writeMockPmtiles } from './vectorPacksTestHelper'

let dir = ''

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'shelter-packs-'))
})

afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('vectorPacks', () => {
  it('validates a valid MVT pmtiles header', async () => {
    const source = join(dir, 'tel-aviv.pmtiles')
    await writeMockPmtiles(source, {
      z: 17,
      x: 1,
      y: 2,
      minZoom: 15,
      maxZoom: 19,
      bounds: { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }
    })
    const result = await validatePackHeader(source)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.minZoom).toBe(15)
      expect(result.maxZoom).toBe(19)
      expect(result.tileType).toBe(1)
      expect(result.bounds).toEqual({
        north: 32.09,
        south: 32.08,
        east: 34.79,
        west: 34.77
      })
    }
  })

  it('rejects non-MVT packs and corrupt files', async () => {
    const raster = join(dir, 'raster.pmtiles')
    await writeMockPmtiles(raster, { tileType: 2 })
    const rasterResult = await validatePackHeader(raster)
    expect(rasterResult).toMatchObject({ ok: false, error: 'packs.unsupportedTileType' })

    const corrupt = join(dir, 'corrupt.pmtiles')
    await writeFile(corrupt, 'not a pmtiles file')
    const corruptResult = await validatePackHeader(corrupt)
    expect(corruptResult).toMatchObject({ ok: false, error: 'packs.invalidPack' })

    const missing = await validatePackHeader(join(dir, 'missing.pmtiles'))
    expect(missing).toMatchObject({ ok: false, error: 'packs.invalidPack' })
  })

  it('imports a pack atomically, writes index.json and lists it', async () => {
    const source = join(dir, 'my-city.pmtiles')
    const sourceBytes = await writeMockPmtiles(source, {
      z: 17,
      x: 1,
      y: 2,
      minZoom: 16,
      maxZoom: 18
    })

    const imported = await importPack(dir, source)
    expect(imported.packId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    )
    expect(imported.copiedTo).toBe(resolvePackPath(dir, imported.packId))
    expect(await readFile(imported.copiedTo)).toEqual(Buffer.from(sourceBytes))

    const indexRaw = await readFile(
      join(dir, PACKS_DIR_NAME, PACKS_INDEX_FILE_NAME),
      'utf8'
    )
    const index = JSON.parse(indexRaw)
    expect(index.schemaVersion).toBe(1)
    expect(index.packs[imported.packId]).toMatchObject({
      fileName: 'my-city.pmtiles',
      sizeBytes: sourceBytes.length,
      header: { minZoom: 16, maxZoom: 18, tileType: 1 }
    })

    const listed = await listPacks(dir)
    expect(listed).toHaveLength(1)
    expect(listed[0]).toMatchObject({
      packId: imported.packId,
      fileName: 'my-city.pmtiles',
      sizeBytes: sourceBytes.length,
      header: { minZoom: 16, maxZoom: 18, tileType: 1 }
    })
    expect(listed[0].mtime).toBeGreaterThan(0)
  })

  it('returns an empty list when packs/ does not exist', async () => {
    await expect(listPacks(dir)).resolves.toEqual([])
  })

  it('falls back for a pack file missing from index.json', async () => {
    const packsDir = join(dir, PACKS_DIR_NAME)
    await mkdir(packsDir, { recursive: true })
    const packId = '123e4567-e89b-12d3-a456-426614174000'
    await writeMockPmtiles(join(packsDir, `${packId}.pmtiles`), {
      z: 17,
      x: 0,
      y: 0,
      minZoom: 17,
      maxZoom: 17
    })

    const listed = await listPacks(dir)
    expect(listed).toHaveLength(1)
    expect(listed[0]).toMatchObject({
      packId,
      fileName: `${packId}.pmtiles`,
      header: { minZoom: 17, maxZoom: 17, tileType: 1 }
    })
  })

  it('ignores corrupt index.json and non-pack files', async () => {
    const packsDir = join(dir, PACKS_DIR_NAME)
    await mkdir(packsDir, { recursive: true })
    await writeFile(join(packsDir, PACKS_INDEX_FILE_NAME), '{bad json', 'utf8')
    await writeFile(join(packsDir, 'notes.txt'), 'hello', 'utf8')
    await expect(listPacks(dir)).resolves.toEqual([])
  })

  it('rejects invalid imports without copying', async () => {
    const source = join(dir, 'bad.txt')
    await writeFile(source, 'not pmtiles', 'utf8')
    await expect(importPack(dir, source)).rejects.toThrow(/packs\.invalidExtension/)

    const badPack = join(dir, 'bad.pmtiles')
    await writeFile(badPack, 'not pmtiles', 'utf8')
    await expect(importPack(dir, badPack)).rejects.toThrow(/packs\.invalidPack/)
    await expect(listPacks(dir)).resolves.toEqual([])
  })

  it('reads a tile and returns empty bytes for a missing tile', async () => {
    const source = join(dir, 'tiles.pmtiles')
    const tileBytes = new Uint8Array([9, 8, 7, 6])
    await writeMockPmtiles(source, { z: 17, x: 1, y: 2, tileBytes })
    const { packId } = await importPack(dir, source)

    await expect(getPackTile(dir, packId, 17, 1, 2)).resolves.toEqual(tileBytes)
    await expect(getPackTile(dir, packId, 17, 0, 0)).resolves.toEqual(new Uint8Array())

    await expect(getPackTile(dir, packId, -1, 0, 0)).rejects.toThrow(/packs\.invalidTile/)
    await expect(getPackTile(dir, packId, 0, 2, 0)).rejects.toThrow(/packs\.invalidTile/)
    await expect(getPackTile(dir, 'not-a-uuid' as string, 17, 0, 0)).rejects.toThrow(
      /packs\.invalidPackId/
    )
  })

  it('deletes a pack and its index entry', async () => {
    const source = join(dir, 'delete-me.pmtiles')
    await writeMockPmtiles(source)
    const { packId, copiedTo } = await importPack(dir, source)
    await deletePack(dir, packId)
    await expect(readFile(copiedTo)).rejects.toThrow()
    await expect(listPacks(dir)).resolves.toEqual([])
    // Deleting an already-missing pack is harmless.
    await expect(deletePack(dir, packId)).resolves.toBeUndefined()
  })
})

describe('isHeaderInfo bounds validation', () => {
  const header = (bounds: unknown): unknown => ({
    minZoom: 0,
    maxZoom: 14,
    tileType: 1,
    bounds
  })
  const VALID = { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }

  it('accepts valid bounds and null bounds', () => {
    expect(isHeaderInfo(header(VALID))).toBe(true)
    expect(isHeaderInfo(header(null))).toBe(true)
  })

  it('rejects reversed bounds', () => {
    expect(isHeaderInfo(header({ ...VALID, north: 32.08, south: 32.09 }))).toBe(false)
    expect(isHeaderInfo(header({ ...VALID, east: 34.77, west: 34.79 }))).toBe(false)
  })

  it('rejects out-of-range latitude and longitude', () => {
    expect(isHeaderInfo(header({ ...VALID, north: 999 }))).toBe(false)
    expect(isHeaderInfo(header({ ...VALID, north: 91 }))).toBe(false)
    expect(isHeaderInfo(header({ ...VALID, south: -91 }))).toBe(false)
    expect(isHeaderInfo(header({ ...VALID, east: 999 }))).toBe(false)
    expect(isHeaderInfo(header({ ...VALID, east: 181 }))).toBe(false)
    expect(isHeaderInfo(header({ ...VALID, west: -181 }))).toBe(false)
  })

  it('rejects non-finite bounds', () => {
    expect(isHeaderInfo(header({ ...VALID, north: Infinity }))).toBe(false)
    expect(isHeaderInfo(header({ ...VALID, south: -Infinity }))).toBe(false)
    expect(isHeaderInfo(header({ ...VALID, east: NaN }))).toBe(false)
    expect(isHeaderInfo(header({ ...VALID, west: NaN }))).toBe(false)
  })

  it('rejects non-object and incomplete bounds', () => {
    expect(isHeaderInfo(header('36,34'))).toBe(false)
    expect(isHeaderInfo(header([34.77, 32.08, 34.79, 32.09]))).toBe(false)
    expect(isHeaderInfo(header(42))).toBe(false)
    expect(isHeaderInfo(header({ north: 32.09, south: 32.08, east: 34.79 }))).toBe(false)
  })
})
