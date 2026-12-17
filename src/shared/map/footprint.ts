import { pointInPolygon } from '../domain/coverage'
import type { Footprint, Point2D, Shelter, ShelterType } from '../domain/types'

export interface FootprintBBox {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export function effectiveFootprint(
  shelter: Pick<Shelter, 'customFootprint'>,
  type: Pick<ShelterType, 'footprint'>
): Footprint {
  return shelter.customFootprint ?? type.footprint
}

export function normalizeRotationDeg(rotationDeg?: number): number {
  if (typeof rotationDeg !== 'number' || !Number.isFinite(rotationDeg)) return 0
  const normalized = rotationDeg % 360
  return normalized < 0 ? normalized + 360 : normalized
}

export function rotatePoint(point: Point2D, rotationDeg: number): Point2D {
  const radians = (normalizeRotationDeg(rotationDeg) * Math.PI) / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  return {
    x: point.x * cos - point.y * sin,
    y: point.x * sin + point.y * cos
  }
}

export function footprintPoints(footprint: Footprint): Point2D[] {
  if (footprint.kind === 'rect') {
    const halfWidth = footprint.widthM / 2
    const halfHeight = footprint.heightM / 2
    return [
      { x: -halfWidth, y: -halfHeight },
      { x: halfWidth, y: -halfHeight },
      { x: halfWidth, y: halfHeight },
      { x: -halfWidth, y: halfHeight }
    ]
  }
  return footprint.points.map((point) => ({ x: point.x, y: point.y }))
}

export function boundsOfPoints(points: readonly Point2D[]): FootprintBBox {
  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY
  let found = false
  for (const point of points) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) continue
    found = true
    if (point.x < minX) minX = point.x
    if (point.y < minY) minY = point.y
    if (point.x > maxX) maxX = point.x
    if (point.y > maxY) maxY = point.y
  }
  if (!found) return { minX: 0, minY: 0, maxX: 0, maxY: 0 }
  return { minX, minY, maxX, maxY }
}

export function footprintAABB(footprint: Footprint, rotationDeg = 0): FootprintBBox {
  const rotation = normalizeRotationDeg(rotationDeg)
  const points = footprintPoints(footprint)
  const transformed = rotation === 0 ? points : points.map((p) => rotatePoint(p, rotation))
  return boundsOfPoints(transformed)
}

export function footprintSize(footprint: Footprint): { widthM: number; heightM: number } {
  const box = footprintAABB(footprint, 0)
  return {
    widthM: Math.max(0, box.maxX - box.minX),
    heightM: Math.max(0, box.maxY - box.minY)
  }
}

export function pointInFootprint(
  point: Point2D,
  footprint: Footprint,
  rotationDeg = 0
): boolean {
  const unrotated = rotatePoint(point, -normalizeRotationDeg(rotationDeg))
  if (footprint.kind === 'rect') {
    return (
      Math.abs(unrotated.x) <= footprint.widthM / 2 &&
      Math.abs(unrotated.y) <= footprint.heightM / 2
    )
  }
  return pointInPolygon(unrotated, footprint.points)
}

export function pointInShelterFootprint(
  pointLocal: Point2D,
  shelter: Pick<Shelter, 'position' | 'customFootprint' | 'rotationDeg'>,
  type: Pick<ShelterType, 'footprint'>
): boolean {
  const relative = {
    x: pointLocal.x - shelter.position.x,
    y: pointLocal.y - shelter.position.y
  }
  return pointInFootprint(
    relative,
    effectiveFootprint(shelter, type),
    shelter.rotationDeg ?? 0
  )
}

export function polygonArea(points: readonly Point2D[]): number {
  if (points.length < 3) return 0
  let sum = 0
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    if (
      !Number.isFinite(a.x) ||
      !Number.isFinite(a.y) ||
      !Number.isFinite(b.x) ||
      !Number.isFinite(b.y)
    ) {
      return 0
    }
    sum += a.x * b.y - b.x * a.y
  }
  return Math.abs(sum) / 2
}

export function polygonCentroid(points: readonly Point2D[]): Point2D {
  if (points.length === 0) return { x: 0, y: 0 }
  let twiceArea = 0
  let cx = 0
  let cy = 0
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    const cross = a.x * b.y - b.x * a.y
    twiceArea += cross
    cx += (a.x + b.x) * cross
    cy += (a.y + b.y) * cross
  }
  if (Math.abs(twiceArea) > 1e-12) {
    const factor = 1 / (3 * twiceArea)
    const centroid = { x: cx * factor, y: cy * factor }
    if (Number.isFinite(centroid.x) && Number.isFinite(centroid.y)) return centroid
  }
  const sum = points.reduce(
    (acc, point) => ({ x: acc.x + point.x, y: acc.y + point.y }),
    { x: 0, y: 0 }
  )
  return { x: sum.x / points.length, y: sum.y / points.length }
}

export function scalePolygonToSize(
  points: readonly Point2D[],
  widthM: number,
  heightM: number
): Point2D[] {
  if (points.length === 0) return []
  const box = boundsOfPoints(points)
  const oldWidth = box.maxX - box.minX
  const oldHeight = box.maxY - box.minY
  if (
    !Number.isFinite(widthM) ||
    !Number.isFinite(heightM) ||
    widthM <= 0 ||
    heightM <= 0 ||
    oldWidth <= 0 ||
    oldHeight <= 0
  ) {
    return points.map((point) => ({ x: point.x, y: point.y }))
  }
  const scaleX = widthM / oldWidth
  const scaleY = heightM / oldHeight
  const centroid = polygonCentroid(points)
  return points.map((point) => ({
    x: centroid.x + (point.x - centroid.x) * scaleX,
    y: centroid.y + (point.y - centroid.y) * scaleY
  }))
}
