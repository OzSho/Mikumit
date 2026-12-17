/**
 * Pure CRS84 (EPSG:4326) WMTS tile math. No DOM, no fs, no network.
 *
 * Grid (per the server doc):
 * - level z has cols = 2^(z+1), rows = 2^z
 * - tile size in degrees = 360 / 2^(z+1)
 * - x = floor((lon + 180) / size)
 * - y = floor((90 - lat) / size)   (y counts from north down)
 */

export type PanDirection = 'n' | 's' | 'e' | 'w'

export interface WmtsTileSource {
  serverUrl: string
  layer: string
  token: string
}

export interface TileXY {
  x: number
  y: number
}

export interface TileBounds {
  n: number
  s: number
  e: number
  w: number
}

export const WMTS_MATRIX_SET = 'WorldCRS84'
export const TILE_SIZE_PX = 256
export const MIN_ZOOM = 0
export const MAX_ZOOM = 22
export const PREVIEW_WIDTH_PX = 480
export const PREVIEW_HEIGHT_PX = 360

const MASKED_TOKEN = '***'

function assertZoom(z: number): void {
  if (!Number.isInteger(z) || z < MIN_ZOOM || z > MAX_ZOOM) {
    throw new RangeError('wmts.invalidZoom')
  }
}

function wrapLon(lon: number): number {
  return ((((lon + 180) % 360) + 360) % 360) - 180
}

function clampLat(lat: number): number {
  return Math.min(90, Math.max(-90, lat))
}

export function tileSizeDegrees(z: number): number {
  assertZoom(z)
  return 360 / 2 ** (z + 1)
}

export function gridDimensions(z: number): { cols: number; rows: number } {
  assertZoom(z)
  return { cols: 2 ** (z + 1), rows: 2 ** z }
}

export function lonLatToTile(lat: number, lon: number, z: number): TileXY {
  assertZoom(z)
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new RangeError('wmts.invalidCoordinate')
  }
  const size = tileSizeDegrees(z)
  const { cols, rows } = gridDimensions(z)
  const wrappedLon = wrapLon(lon)
  const clampedLat = clampLat(lat)
  const rawX = Math.floor((wrappedLon + 180) / size)
  const rawY = Math.floor((90 - clampedLat) / size)
  const x = ((rawX % cols) + cols) % cols
  const y = Math.min(rows - 1, Math.max(0, rawY))
  return { x, y }
}

export function tileLatLonBounds(z: number, x: number, y: number): TileBounds {
  assertZoom(z)
  const { cols, rows } = gridDimensions(z)
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= cols || y < 0 || y >= rows) {
    throw new RangeError('wmts.invalidTile')
  }
  const size = tileSizeDegrees(z)
  const w = -180 + x * size
  const e = -180 + (x + 1) * size
  const n = 90 - y * size
  const s = 90 - (y + 1) * size
  return { n, s, e, w }
}

export function panCenter(
  lat: number,
  lon: number,
  z: number,
  direction: PanDirection
): { lat: number; lon: number } {
  assertZoom(z)
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new RangeError('wmts.invalidCoordinate')
  }
  const size = tileSizeDegrees(z)
  const lonStep = ((PREVIEW_WIDTH_PX / TILE_SIZE_PX) * size) / 2
  const latStep = ((PREVIEW_HEIGHT_PX / TILE_SIZE_PX) * size) / 2
  let nextLat = lat
  let nextLon = lon
  switch (direction) {
    case 'n':
      nextLat = lat + latStep
      break
    case 's':
      nextLat = lat - latStep
      break
    case 'e':
      nextLon = lon + lonStep
      break
    case 'w':
      nextLon = lon - lonStep
      break
  }
  return { lat: clampLat(nextLat), lon: wrapLon(nextLon) }
}

function buildTileUrl(cfg: WmtsTileSource, z: number, x: number, y: number, token: string): string {
  const base = cfg.serverUrl.replace(/\/+$/, '')
  return `${base}/${cfg.layer}/${WMTS_MATRIX_SET}/${z}/${x}/${y}.png?token=${token}`
}

export function tileUrl(cfg: WmtsTileSource, z: number, x: number, y: number): string {
  return buildTileUrl(cfg, z, x, y, cfg.token)
}

export function displayUrl(cfg: WmtsTileSource, z: number, x: number, y: number): string {
  return buildTileUrl(cfg, z, x, y, MASKED_TOKEN)
}
