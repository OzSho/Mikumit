import {
  GLYPH_PROTOCOL,
  isGlyphFontStack,
  isGlyphRange
} from '../../../shared/map/vector/glyphConfig'

const VECTOR_PROTOCOL = 'mikumit-tiles'

const TILE_URL_PATTERN = /^mikumit-tiles:\/\/([^/]+)\/(\d+)\/(\d+)\/(\d+)$/

const GLYPH_URL_PATTERN = /^mikumit-glyphs:\/\/([^/]+)\/(\d+-\d+)\.pbf$/

export interface ParsedGlyphUrl {
  fontstack: string
  range: string
}

export function parseGlyphUrl(url: string): ParsedGlyphUrl | null {
  const match = GLYPH_URL_PATTERN.exec(url)
  if (match === null) return null
  let fontstack: string
  try {
    fontstack = decodeURIComponent(match[1])
  } catch {
    return null
  }
  const range = match[2]
  if (!isGlyphFontStack(fontstack) || !isGlyphRange(range)) return null
  return { fontstack, range }
}

export interface ParsedVectorTileUrl {
  packId: string
  z: number
  x: number
  y: number
}

export function parseVectorTileUrl(url: string): ParsedVectorTileUrl | null {
  const match = TILE_URL_PATTERN.exec(url)
  if (match === null) return null
  return {
    packId: match[1],
    z: Number(match[2]),
    x: Number(match[3]),
    y: Number(match[4])
  }
}

let protocolPromise: Promise<void> | null = null

async function registerProtocol(): Promise<void> {
  const maplibre = await import('maplibre-gl')
  maplibre.addProtocol(VECTOR_PROTOCOL, async (params, abortController) => {
    const parsed = parseVectorTileUrl(params.url)
    if (parsed === null) {
      throw new Error('vectorProtocol.invalidUrl')
    }
    if (abortController.signal.aborted) {
      throw new Error('vectorProtocol.aborted')
    }
    const { data } = await window.shelterApi.getPackTile(
      parsed.packId,
      parsed.z,
      parsed.x,
      parsed.y
    )
    if (abortController.signal.aborted) {
      throw new Error('vectorProtocol.aborted')
    }
    const copy = new Uint8Array(data)
    return {
      data: copy.buffer.slice(copy.byteOffset, copy.byteOffset + copy.byteLength) as ArrayBuffer
    }
  })
  maplibre.addProtocol(GLYPH_PROTOCOL, async (params, abortController) => {
    const parsed = parseGlyphUrl(params.url)
    if (parsed === null) {
      throw new Error('vectorProtocol.invalidGlyphUrl')
    }
    if (abortController.signal.aborted) {
      throw new Error('vectorProtocol.aborted')
    }
    const { data } = await window.shelterApi.getGlyphRange(parsed.fontstack, parsed.range)
    if (abortController.signal.aborted) {
      throw new Error('vectorProtocol.aborted')
    }
    const copy = new Uint8Array(data)
    return {
      data: copy.buffer.slice(copy.byteOffset, copy.byteOffset + copy.byteLength) as ArrayBuffer
    }
  })
}

export function ensureVectorProtocol(): Promise<void> {
  if (protocolPromise === null) {
    protocolPromise = registerProtocol().catch((error) => {
      protocolPromise = null
      throw error
    })
  }
  return protocolPromise
}
