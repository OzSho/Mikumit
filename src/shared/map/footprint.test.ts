import { describe, expect, it } from 'vitest'
import type { Footprint, Shelter, ShelterType } from '../domain/types'
import {
  effectiveFootprint,
  footprintAABB,
  footprintSize,
  normalizeRotationDeg,
  pointInFootprint,
  pointInShelterFootprint,
  polygonArea,
  polygonCentroid,
  rotatePoint,
  scalePolygonToSize
} from './footprint'

const rect: Footprint = { kind: 'rect', widthM: 4, heightM: 2 }
const triangle: Footprint = {
  kind: 'polygon',
  points: [
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 0, y: 3 }
  ]
}

describe('footprint helpers', () => {
  it('normalizes rotation degrees', () => {
    expect(normalizeRotationDeg(undefined)).toBe(0)
    expect(normalizeRotationDeg(Number.NaN)).toBe(0)
    expect(normalizeRotationDeg(360)).toBe(0)
    expect(normalizeRotationDeg(-90)).toBe(270)
    expect(normalizeRotationDeg(450)).toBe(90)
  })

  it('rotates points clockwise in screen coordinates', () => {
    const result = rotatePoint({ x: 1, y: 0 }, 90)
    expect(result.x).toBeCloseTo(0, 10)
    expect(result.y).toBeCloseTo(1, 10)
  })

  it('computes rotated AABB and size for rect footprints', () => {
    expect(footprintAABB(rect, 0)).toEqual({ minX: -2, minY: -1, maxX: 2, maxY: 1 })
    const rotated = footprintAABB(rect, 90)
    expect(rotated.minX).toBeCloseTo(-1, 10)
    expect(rotated.maxX).toBeCloseTo(1, 10)
    expect(rotated.minY).toBeCloseTo(-2, 10)
    expect(rotated.maxY).toBeCloseTo(2, 10)
    expect(footprintSize(rect)).toEqual({ widthM: 4, heightM: 2 })
  })

  it('uses customFootprint when present', () => {
    const type: Pick<ShelterType, 'footprint'> = { footprint: rect }
    expect(effectiveFootprint({}, type)).toEqual(rect)
    expect(effectiveFootprint({ customFootprint: triangle }, type)).toEqual(triangle)
  })

  it('hit-tests with inverse rotation around the position', () => {
    expect(pointInFootprint({ x: 0, y: 0.5 }, rect, 0)).toBe(true)
    expect(pointInFootprint({ x: 0, y: 1.5 }, rect, 0)).toBe(false)
    expect(pointInFootprint({ x: 0, y: 1.5 }, rect, 90)).toBe(true)
    expect(pointInFootprint({ x: 0, y: 2.5 }, rect, 90)).toBe(false)

    const type: Pick<ShelterType, 'footprint'> = { footprint: rect }
    const shelter: Pick<Shelter, 'position' | 'customFootprint' | 'rotationDeg'> = {
      position: { x: 10, y: 10 },
      rotationDeg: 90
    }
    expect(pointInShelterFootprint({ x: 10, y: 11.5 }, shelter, type)).toBe(true)
    expect(pointInShelterFootprint({ x: 10, y: 12.5 }, shelter, type)).toBe(false)
  })

  it('computes shoelace area and area centroid for polygons', () => {
    expect(
      polygonArea([
        { x: 0, y: 0 },
        { x: 4, y: 0 },
        { x: 0, y: 3 }
      ])
    ).toBe(6)
    const centroid = polygonCentroid([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 0, y: 3 }
    ])
    expect(centroid.x).toBeCloseTo(4 / 3, 10)
    expect(centroid.y).toBeCloseTo(1, 10)
  })

  it('scales polygon vertices around its centroid to target width/height', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 0, y: 3 }
    ]
    const scaled = scalePolygonToSize(points, 8, 6)
    const box = footprintAABB({ kind: 'polygon', points: scaled }, 0)
    expect(box.maxX - box.minX).toBeCloseTo(8, 10)
    expect(box.maxY - box.minY).toBeCloseTo(6, 10)
    expect(polygonArea(scaled)).toBeCloseTo(24, 10)
  })
})
