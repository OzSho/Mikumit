import type { Point2D } from '../../domain/types'

export interface VectorBounds {
  north: number
  south: number
  east: number
  west: number
}

export interface LonLat {
  lon: number
  lat: number
}

const METERS_PER_DEG_LAT = 111132
const METERS_PER_DEG_LON_EQUATOR = 111320

const ERROR_INVALID_BOUNDS = 'vector.invalidBounds'
const ERROR_INVALID_COORDINATE = 'vector.invalidCoordinate'

export function metersPerDegreeLat(): number {
  return METERS_PER_DEG_LAT
}

export function metersPerDegreeLon(refLat: number): number {
  if (!Number.isFinite(refLat) || refLat < -90 || refLat > 90) {
    throw new RangeError(ERROR_INVALID_COORDINATE)
  }
  return METERS_PER_DEG_LON_EQUATOR * Math.cos((refLat * Math.PI) / 180)
}

export function isValidBounds(bounds: unknown): bounds is VectorBounds {
  if (typeof bounds !== 'object' || bounds === null) return false
  const candidate = bounds as Record<string, unknown>
  const { north, south, east, west } = candidate
  if (
    typeof north !== 'number' ||
    typeof south !== 'number' ||
    typeof east !== 'number' ||
    typeof west !== 'number'
  ) {
    return false
  }
  if (
    !Number.isFinite(north) ||
    !Number.isFinite(south) ||
    !Number.isFinite(east) ||
    !Number.isFinite(west)
  ) {
    return false
  }
  if (north < -90 || north > 90 || south < -90 || south > 90) return false
  if (west < -180 || west > 180 || east < -180 || east > 180) return false
  return north > south && east > west
}

export function assertValidBounds(bounds: VectorBounds): void {
  if (!isValidBounds(bounds)) {
    throw new RangeError(ERROR_INVALID_BOUNDS)
  }
}

export function referenceLatitude(bounds: VectorBounds): number {
  assertValidBounds(bounds)
  return (bounds.north + bounds.south) / 2
}

export function lonLatToMeters(lon: number, lat: number, bounds: VectorBounds): Point2D {
  assertValidBounds(bounds)
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
    throw new RangeError(ERROR_INVALID_COORDINATE)
  }
  const refLat = (bounds.north + bounds.south) / 2
  return {
    x: (lon - bounds.west) * metersPerDegreeLon(refLat),
    y: (bounds.north - lat) * METERS_PER_DEG_LAT
  }
}

export function metersToLonLat(point: Point2D, bounds: VectorBounds): LonLat {
  assertValidBounds(bounds)
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError(ERROR_INVALID_COORDINATE)
  }
  const refLat = (bounds.north + bounds.south) / 2
  const metersPerDegLon = metersPerDegreeLon(refLat)
  return {
    lon: bounds.west + point.x / metersPerDegLon,
    lat: bounds.north - point.y / METERS_PER_DEG_LAT
  }
}

export function bboxSizeMeters(bounds: VectorBounds): { width: number; height: number } {
  assertValidBounds(bounds)
  const refLat = (bounds.north + bounds.south) / 2
  return {
    width: (bounds.east - bounds.west) * metersPerDegreeLon(refLat),
    height: (bounds.north - bounds.south) * METERS_PER_DEG_LAT
  }
}
