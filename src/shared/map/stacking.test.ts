import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type { Footprint, ID, Point2D, Shelter, ShelterType } from '../domain/types'
import { bboxOf, bboxOverlapRatio, groupStacks } from './stacking'

const now = '2026-01-01T00:00:00.000Z'

const typesById: Record<ID, ShelterType> = Object.fromEntries(
  createEmptyProject().shelterTypes.map((type) => [type.id, type])
)

function makeShelter(id: ID, typeId: ID, position: Point2D, mapNodeId: ID = 'node-1'): Shelter {
  return {
    id,
    typeId,
    mapNodeId,
    position,
    capacitySource: 'area',
    areaM2: 20,
    capacityPeople: 80,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 62.4,
    radiusIsOverride: false,
    createdAt: now,
    updatedAt: now
  }
}

describe('bboxOf', () => {
  it('centers a rect footprint on the origin', () => {
    expect(bboxOf(typesById.rehavam.footprint)).toEqual({
      minX: -2,
      minY: -2.5,
      maxX: 2,
      maxY: 2.5
    })
  })

  it('computes polygon bounds from points and returns zero bbox for empty polygon', () => {
    const polygon: Footprint = {
      kind: 'polygon',
      points: [
        { x: -1, y: -2 },
        { x: 3, y: 1 },
        { x: 0, y: 4 }
      ]
    }
    expect(bboxOf(polygon)).toEqual({ minX: -1, minY: -2, maxX: 3, maxY: 4 })
    expect(bboxOf({ kind: 'polygon', points: [] })).toEqual({
      minX: 0,
      minY: 0,
      maxX: 0,
      maxY: 0
    })
  })
})

describe('bboxOverlapRatio', () => {
  it('returns zero when either bbox has zero area or they do not overlap', () => {
    const zero = { minX: 0, minY: 0, maxX: 0, maxY: 0 }
    const normal = { minX: -1, minY: -1, maxX: 1, maxY: 1 }
    expect(bboxOverlapRatio(zero, normal)).toBe(0)
    expect(bboxOverlapRatio(normal, zero)).toBe(0)
    expect(bboxOverlapRatio(normal, { minX: 5, minY: 5, maxX: 7, maxY: 7 })).toBe(0)
  })

  it('uses the smaller bbox area as the denominator', () => {
    const rehavam = { minX: -2, minY: -2.5, maxX: 2, maxY: 2.5 }
    const migunit = { minX: -1.5, minY: -1.5, maxX: 1.5, maxY: 1.5 }
    expect(bboxOverlapRatio(rehavam, migunit)).toBe(1)
  })
})

describe('groupStacks', () => {
  it('stacks two rehavam at the same point into one cluster with centroid', () => {
    const shelters = [
      makeShelter('a', 'rehavam', { x: 10, y: 20 }),
      makeShelter('b', 'rehavam', { x: 10, y: 20 })
    ]
    const stacks = groupStacks(shelters, typesById)
    expect(stacks).toEqual([{ centroid: { x: 10, y: 20 }, shelterIds: ['a', 'b'] }])
  })

  it('applies the 50% threshold strictly along x offsets of 1m, 2m, 3m', () => {
    const at1 = groupStacks(
      [makeShelter('a', 'rehavam', { x: 0, y: 0 }), makeShelter('b', 'rehavam', { x: 1, y: 0 })],
      typesById
    )
    expect(at1).toHaveLength(1)
    expect(at1[0].shelterIds).toEqual(['a', 'b'])

    const at2 = groupStacks(
      [makeShelter('a', 'rehavam', { x: 0, y: 0 }), makeShelter('b', 'rehavam', { x: 2, y: 0 })],
      typesById
    )
    expect(at2).toHaveLength(2)

    const at3 = groupStacks(
      [makeShelter('a', 'rehavam', { x: 0, y: 0 }), makeShelter('b', 'rehavam', { x: 3, y: 0 })],
      typesById
    )
    expect(at3).toHaveLength(2)
  })

  it('handles rehavam + migunit of different sizes', () => {
    const same = groupStacks(
      [makeShelter('r', 'rehavam', { x: 0, y: 0 }), makeShelter('m', 'migunit', { x: 0, y: 0 })],
      typesById
    )
    expect(same).toHaveLength(1)
    expect(same[0].shelterIds).toEqual(['r', 'm'])

    const boundary = groupStacks(
      [makeShelter('r', 'rehavam', { x: 0, y: 0 }), makeShelter('m', 'migunit', { x: 2, y: 0 })],
      typesById
    )
    expect(boundary).toHaveLength(2)
  })

  it('clusters chained overlaps transitively with union-find', () => {
    const shelters = [
      makeShelter('a', 'rehavam', { x: 0, y: 0 }),
      makeShelter('b', 'rehavam', { x: 1.5, y: 0 }),
      makeShelter('c', 'rehavam', { x: 3, y: 0 })
    ]
    const stacks = groupStacks(shelters, typesById)
    expect(stacks).toHaveLength(1)
    expect(stacks[0].shelterIds).toEqual(['a', 'b', 'c'])
    expect(stacks[0].centroid).toEqual({ x: 1.5, y: 0 })
  })

  it('keeps far-apart shelters in separate singleton clusters', () => {
    const shelters = [
      makeShelter('a', 'rehavam', { x: 0, y: 0 }),
      makeShelter('b', 'rehavam', { x: 100, y: 0 })
    ]
    expect(groupStacks(shelters, typesById)).toEqual([
      { centroid: { x: 0, y: 0 }, shelterIds: ['a'] },
      { centroid: { x: 100, y: 0 }, shelterIds: ['b'] }
    ])
  })

  it('clusters shelters across nodes when callers pass positions in a shared frame', () => {
    const shelters = [
      makeShelter('a', 'rehavam', { x: 0, y: 0 }, 'node-1'),
      makeShelter('b', 'rehavam', { x: 0, y: 0 }, 'node-2')
    ]
    const stacks = groupStacks(shelters, typesById)
    expect(stacks).toEqual([{ centroid: { x: 0, y: 0 }, shelterIds: ['a', 'b'] }])
  })

  it('uses rotated AABB for stacking so rotated shelters that overlap visually stack', () => {
    const base = [
      makeShelter('a', 'rehavam', { x: 0, y: 0 }),
      makeShelter('b', 'rehavam', { x: 2, y: 0 })
    ]
    expect(groupStacks(base, typesById)).toHaveLength(2)
    const rotated = base.map((shelter) => ({ ...shelter, rotationDeg: 90 }))
    expect(groupStacks(rotated, typesById)).toHaveLength(1)
  })

  it('uses customFootprint for stacking bbox when present', () => {
    const small = {
      kind: 'polygon' as const,
      points: [
        { x: -0.5, y: -0.5 },
        { x: 0.5, y: -0.5 },
        { x: 0.5, y: 0.5 },
        { x: -0.5, y: 0.5 }
      ]
    }
    const shelters = [
      { ...makeShelter('a', 'rehavam', { x: 0, y: 0 }), customFootprint: small },
      { ...makeShelter('b', 'rehavam', { x: 0.25, y: 0 }), customFootprint: small }
    ]
    const stacks = groupStacks(shelters, typesById)
    expect(stacks).toHaveLength(1)
  })

  it('skips shelters whose type is missing', () => {
    const shelters = [
      makeShelter('a', 'rehavam', { x: 0, y: 0 }),
      makeShelter('missing', 'no-such-type', { x: 0, y: 0 })
    ]
    expect(groupStacks(shelters, typesById)).toEqual([
      { centroid: { x: 0, y: 0 }, shelterIds: ['a'] }
    ])
  })
})
