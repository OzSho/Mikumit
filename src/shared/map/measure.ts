import { distance, metersToPx, pxToMeters } from '../domain/geometry'
import type { Point2D } from '../domain/types'

function isFinitePoint(point: Point2D): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y)
}

export function measureDistanceMeters(
  pointA: Point2D,
  pointB: Point2D,
  pixelsPerMeter: number
): number | null {
  if (!Number.isFinite(pixelsPerMeter) || pixelsPerMeter <= 0) return null
  if (!isFinitePoint(pointA) || !isFinitePoint(pointB)) return null

  try {
    const pixelsA = metersToPx(pointA, pixelsPerMeter)
    const pixelsB = metersToPx(pointB, pixelsPerMeter)
    const metersA = pxToMeters(pixelsA, pixelsPerMeter)
    const metersB = pxToMeters(pixelsB, pixelsPerMeter)
    return distance(metersA, metersB)
  } catch {
    return null
  }
}

export function formatMeters(meters: number): string {
  return `${meters.toFixed(2)} m`
}
