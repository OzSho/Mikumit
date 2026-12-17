import { DOMAIN_DEFAULTS, type Point2D, type ShelterType } from '../domain/types'
import { polygonArea, scalePolygonToSize } from './footprint'

export const CUSTOM_POLYGON_TYPE_ID = 'customPolygon'
export const CUSTOM_POLYGON_TYPE_NAME = 'פוליגון מותאם'

export function buildCustomPolygonShelterType(): ShelterType {
  return {
    id: CUSTOM_POLYGON_TYPE_ID,
    name: CUSTOM_POLYGON_TYPE_NAME,
    builtIn: true,
    hidden: true,
    m2PerPerson: DOMAIN_DEFAULTS.defaultM2PerPerson,
    footprint: { kind: 'polygon', points: [] },
    color: '#455A64'
  }
}

export function ensureCustomPolygonType(types: readonly ShelterType[]): ShelterType[] {
  if (types.some((type) => type.id === CUSTOM_POLYGON_TYPE_ID)) {
    return types as ShelterType[]
  }
  return [...types, buildCustomPolygonShelterType()]
}

export interface ResizedCustomPolygon {
  points: Point2D[]
  areaM2: number
}

export function resizeCustomPolygonGeometry(
  points: readonly Point2D[],
  widthM: number,
  heightM: number
): ResizedCustomPolygon {
  const scaled = scalePolygonToSize(points, widthM, heightM)
  return { points: scaled, areaM2: polygonArea(scaled) }
}

/**
 * Q3(b): keep the previous capacity when it still fits under the recomputed
 * derived capacity; clamp down only when the new derived value is lower.
 */
export function preservedCapacityOnResize(
  previousCapacity: number,
  newDerivedCapacity: number
): number {
  if (!Number.isFinite(previousCapacity) || previousCapacity < 1) return 0
  if (!Number.isFinite(newDerivedCapacity) || newDerivedCapacity < 1) return 0
  return Math.min(Math.floor(previousCapacity), Math.floor(newDerivedCapacity))
}
