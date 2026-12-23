import { isValidBounds, type LonLat, type VectorBounds } from './geoFrame'

export interface LatLonPoint {
  lon: number
  lat: number
}

export function boundsFromDrag(start: LatLonPoint, end: LatLonPoint): VectorBounds | null {
  if (
    !Number.isFinite(start.lon) ||
    !Number.isFinite(start.lat) ||
    !Number.isFinite(end.lon) ||
    !Number.isFinite(end.lat)
  ) {
    return null
  }
  const bounds: VectorBounds = {
    north: Math.max(start.lat, end.lat),
    south: Math.min(start.lat, end.lat),
    east: Math.max(start.lon, end.lon),
    west: Math.min(start.lon, end.lon)
  }
  return isValidBounds(bounds) ? bounds : null
}

export function bboxExtendsOutsidePack(
  bounds: VectorBounds,
  packBounds: VectorBounds | null
): boolean {
  if (packBounds === null || !isValidBounds(packBounds)) return false
  return (
    bounds.north > packBounds.north ||
    bounds.south < packBounds.south ||
    bounds.east > packBounds.east ||
    bounds.west < packBounds.west
  )
}

export function formatCoordinate6(value: number): string {
  return Number(value).toFixed(6)
}

export function parseCoordinate6(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

export function roundedBounds(bounds: VectorBounds): VectorBounds {
  const round = (value: number): number => Number(value.toFixed(6))
  return {
    north: round(bounds.north),
    south: round(bounds.south),
    east: round(bounds.east),
    west: round(bounds.west)
  }
}

export function lonLatFromLngLat(value: LonLat | { lng: number; lat: number }): LatLonPoint {
  if ('lon' in value) return { lon: value.lon, lat: value.lat }
  return { lon: value.lng, lat: value.lat }
}
