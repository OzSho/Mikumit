import { ipcMain } from 'electron'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  isGlyphFontStack,
  isGlyphRange,
  type GlyphFontStack,
  type GlyphRange
} from '../../shared/map/vector/glyphConfig'

const ERROR_INVALID_FONTSTACK = 'glyphs.invalidFontstack'
const ERROR_INVALID_RANGE = 'glyphs.invalidRange'
const ERROR_NOT_FOUND = 'glyphs.notFound'

export interface GlyphRequest {
  fontstack: GlyphFontStack
  range: GlyphRange
}

const glyphCache = new Map<string, Uint8Array>()

export function validateGlyphRequest(fontstack: unknown, range: unknown): GlyphRequest {
  if (!isGlyphFontStack(fontstack)) throw new RangeError(ERROR_INVALID_FONTSTACK)
  if (!isGlyphRange(range)) throw new RangeError(ERROR_INVALID_RANGE)
  return { fontstack, range }
}

function isNotFound(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'ENOENT'
  )
}

export async function readGlyphRange(
  glyphsDir: string,
  fontstack: unknown,
  range: unknown
): Promise<Uint8Array> {
  const request = validateGlyphRequest(fontstack, range)
  const cacheKey = `${glyphsDir}\0${request.fontstack}|${request.range}`
  const cached = glyphCache.get(cacheKey)
  if (cached !== undefined) return cached
  const filePath = join(glyphsDir, request.fontstack, `${request.range}.pbf`)
  let buffer: Buffer
  try {
    buffer = await readFile(filePath)
  } catch (error) {
    if (isNotFound(error)) throw new RangeError(ERROR_NOT_FOUND, { cause: error })
    throw error
  }
  const data = new Uint8Array(buffer)
  glyphCache.set(cacheKey, data)
  return data
}

export function registerGlyphIpc(getGlyphsDir: () => string): void {
  ipcMain.handle('glyphs:getRange', async (event, fontstack: unknown, range: unknown) => {
    void event
    const request = validateGlyphRequest(fontstack, range)
    const data = await readGlyphRange(getGlyphsDir(), request.fontstack, request.range)
    return { data }
  })
}
