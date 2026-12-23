import type { PaneSize, Viewport } from '../fitViewport'
import {
  assertValidBounds,
  lonLatToMeters,
  metersPerDegreeLat,
  metersPerDegreeLon,
  metersToLonLat,
  type LonLat,
  type VectorBounds
} from './geoFrame'

/**
 * MapLibre GL's world is 512 CSS pixels wide at zoom 0 (512 px tiles).
 * At zoom Z, one tile covers 360 / 2^Z degrees of longitude at the equator.
 */
export const WORLD_TILE_PX = 512

export interface MapLibreView {
  center: [number, number]
  zoom: number
}

const ERROR_INVALID_INPUT = 'vectorViewport.invalidInput'

function validatePane(paneW: number, paneH: number): void {
  if (
    !Number.isFinite(paneW) ||
    !Number.isFinite(paneH) ||
    paneW <= 0 ||
    paneH <= 0
  ) {
    throw new RangeError(ERROR_INVALID_INPUT)
  }
}

function pixelsPerMeterAtZoom(zoom: number, bounds: VectorBounds): number {
  assertValidBounds(bounds)
  if (!Number.isFinite(zoom)) throw new RangeError(ERROR_INVALID_INPUT)
  const refLat = (bounds.north + bounds.south) / 2
  const metersPerDegLon = metersPerDegreeLon(refLat)
  if (metersPerDegLon <= 0) throw new RangeError(ERROR_INVALID_INPUT)
  return (WORLD_TILE_PX * Math.pow(2, zoom)) / (360 * metersPerDegLon)
}

function zoomForPixelsPerMeter(scale: number, bounds: VectorBounds): number {
  assertValidBounds(bounds)
  if (!Number.isFinite(scale) || scale <= 0) throw new RangeError(ERROR_INVALID_INPUT)
  const refLat = (bounds.north + bounds.south) / 2
  const metersPerDegLon = metersPerDegreeLon(refLat)
  if (metersPerDegLon <= 0) throw new RangeError(ERROR_INVALID_INPUT)
  const zoom = Math.log2((scale * 360 * metersPerDegLon) / WORLD_TILE_PX)
  if (!Number.isFinite(zoom)) throw new RangeError(ERROR_INVALID_INPUT)
  return zoom
}

export function viewportToMapLibre(
  tx: number,
  ty: number,
  scale: number,
  bounds: VectorBounds,
  paneW: number,
  paneH: number
): MapLibreView {
  assertValidBounds(bounds)
  validatePane(paneW, paneH)
  if (
    !Number.isFinite(tx) ||
    !Number.isFinite(ty) ||
    !Number.isFinite(scale) ||
    scale <= 0
  ) {
    throw new RangeError(ERROR_INVALID_INPUT)
  }

  const localCenter = {
    x: (paneW / 2 - tx) / scale,
    y: (paneH / 2 - ty) / scale
  }
  const center = metersToLonLat(localCenter, bounds)
  return {
    center: [center.lon, center.lat],
    zoom: zoomForPixelsPerMeter(scale, bounds)
  }
}

export function mapLibreToViewport(
  center: [number, number] | { lng: number; lat: number } | LonLat,
  zoom: number,
  bounds: VectorBounds,
  paneW: number,
  paneH: number
): Viewport {
  assertValidBounds(bounds)
  validatePane(paneW, paneH)
  if (!Number.isFinite(zoom)) throw new RangeError(ERROR_INVALID_INPUT)

  let lon: number
  let lat: number
  if (Array.isArray(center)) {
    lon = center[0]
    lat = center[1]
  } else if ('lon' in center) {
    lon = center.lon
    lat = center.lat
  } else {
    lon = center.lng
    lat = center.lat
  }
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
    throw new RangeError(ERROR_INVALID_INPUT)
  }

  const scale = pixelsPerMeterAtZoom(zoom, bounds)
  const localCenter = lonLatToMeters(lon, lat, bounds)
  return {
    tx: paneW / 2 - localCenter.x * scale,
    ty: paneH / 2 - localCenter.y * scale,
    scale
  }
}

export function fitVectorPane(
  bounds: VectorBounds,
  paneW: number,
  paneH: number,
  paddingPx: number
): Viewport {
  assertValidBounds(bounds)
  validatePane(paneW, paneH)
  if (!Number.isFinite(paddingPx) || paddingPx < 0) {
    throw new RangeError(ERROR_INVALID_INPUT)
  }
  const availableW = paneW - 2 * paddingPx
  const availableH = paneH - 2 * paddingPx
  if (availableW <= 0 || availableH <= 0) throw new RangeError(ERROR_INVALID_INPUT)
  const refLat = (bounds.north + bounds.south) / 2
  const metersPerDegLon = metersPerDegreeLon(refLat)
  const widthM = (bounds.east - bounds.west) * metersPerDegLon
  const heightM = (bounds.north - bounds.south) * metersPerDegreeLat()
  if (widthM <= 0 || heightM <= 0) throw new RangeError(ERROR_INVALID_INPUT)
  const scale = Math.min(availableW / widthM, availableH / heightM)
  if (!Number.isFinite(scale) || scale <= 0) throw new RangeError(ERROR_INVALID_INPUT)
  return {
    tx: (paneW - widthM * scale) / 2,
    ty: (paneH - heightM * scale) / 2,
    scale
  }
}

export function paneSizeFromRect(rect: { width: number; height: number }): PaneSize {
  return { width: Math.round(rect.width), height: Math.round(rect.height) }
}
