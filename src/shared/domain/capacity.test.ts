import { describe, expect, it } from 'vitest'
import type { Shelter, ShelterType } from './types'
import { areaFromCapacity, capacityFromArea, resolveShelterCapacity } from './capacity'

function makeShelter(overrides: Partial<Shelter> = {}): Shelter {
  return {
    id: 's1',
    typeId: 't1',
    mapNodeId: 'm1',
    position: { x: 0, y: 0 },
    capacitySource: 'area',
    areaM2: 20,
    capacityPeople: 80,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 62.4,
    radiusIsOverride: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides
  }
}

function makeType(overrides: Partial<ShelterType> = {}): ShelterType {
  return {
    id: 't1',
    name: 'type',
    builtIn: false,
    m2PerPerson: 0.25,
    footprint: { kind: 'rect', widthM: 1, heightM: 1 },
    color: '#000000',
    ...overrides
  }
}

describe('capacityFromArea', () => {
  it('uses the default 0.25 m2/person ratio and floors the result', () => {
    expect(capacityFromArea(20, 0.25)).toBe(80)
    expect(capacityFromArea(100, 0.25)).toBe(400)
    expect(capacityFromArea(10, 0.3)).toBe(33)
    expect(capacityFromArea(0.74, 0.25)).toBe(2)
  })

  it('supports custom ratios', () => {
    expect(capacityFromArea(9, 0.5)).toBe(18)
  })

  it('returns 0 for zero or invalid areas', () => {
    expect(capacityFromArea(0, 0.25)).toBe(0)
    expect(capacityFromArea(-5, 0.25)).toBe(0)
    expect(capacityFromArea(Number.NaN, 0.25)).toBe(0)
    expect(capacityFromArea(Number.POSITIVE_INFINITY, 0.25)).toBe(0)
  })

  it('returns 0 for zero, negative, or invalid ratios', () => {
    expect(capacityFromArea(20, 0)).toBe(0)
    expect(capacityFromArea(20, -0.25)).toBe(0)
    expect(capacityFromArea(20, Number.NaN)).toBe(0)
    expect(capacityFromArea(20, Number.POSITIVE_INFINITY)).toBe(0)
  })
})

describe('areaFromCapacity', () => {
  it('derives display area using the ratio', () => {
    expect(areaFromCapacity(80, 0.25)).toBe(20)
    expect(areaFromCapacity(0, 0.25)).toBe(0)
    expect(areaFromCapacity(3, 0.3)).toBeCloseTo(0.9)
  })

  it('returns 0 for invalid people or ratios', () => {
    expect(areaFromCapacity(-1, 0.25)).toBe(0)
    expect(areaFromCapacity(Number.NaN, 0.25)).toBe(0)
    expect(areaFromCapacity(Number.POSITIVE_INFINITY, 0.25)).toBe(0)
    expect(areaFromCapacity(80, 0)).toBe(0)
    expect(areaFromCapacity(80, -0.25)).toBe(0)
    expect(areaFromCapacity(80, Number.NaN)).toBe(0)
    expect(areaFromCapacity(Number.MAX_VALUE, 2)).toBe(0)
  })
})

describe('resolveShelterCapacity', () => {
  it('derives capacity from area and ignores the stored capacityPeople', () => {
    const shelter = makeShelter({ capacitySource: 'area', areaM2: 20, capacityPeople: 999 })
    expect(resolveShelterCapacity(shelter, makeType())).toEqual({
      areaM2: 20,
      capacityPeople: 80
    })
  })

  it('floors capacity when resolving from area', () => {
    const shelter = makeShelter({ capacitySource: 'area', areaM2: 10, capacityPeople: 0 })
    expect(resolveShelterCapacity(shelter, makeType({ m2PerPerson: 0.3 }))).toEqual({
      areaM2: 10,
      capacityPeople: 33
    })
  })

  it('falls back to type.defaultAreaM2 when areaM2 is missing', () => {
    const shelter = makeShelter({
      capacitySource: 'area',
      areaM2: undefined,
      capacityPeople: 0
    })
    expect(resolveShelterCapacity(shelter, makeType({ defaultAreaM2: 40 }))).toEqual({
      areaM2: 40,
      capacityPeople: 160
    })
  })

  it('returns zeros when both area and default area are missing', () => {
    const shelter = makeShelter({
      capacitySource: 'area',
      areaM2: undefined,
      capacityPeople: 0
    })
    expect(resolveShelterCapacity(shelter, makeType())).toEqual({
      areaM2: 0,
      capacityPeople: 0
    })
  })

  it('normalizes invalid area to zero', () => {
    const shelter = makeShelter({
      capacitySource: 'area',
      areaM2: Number.NaN,
      capacityPeople: 80
    })
    expect(resolveShelterCapacity(shelter, makeType({ defaultAreaM2: 40 }))).toEqual({
      areaM2: 0,
      capacityPeople: 0
    })
  })

  it('derives area from capacity when source is people', () => {
    const shelter = makeShelter({
      capacitySource: 'people',
      areaM2: 999,
      capacityPeople: 50
    })
    expect(resolveShelterCapacity(shelter, makeType())).toEqual({
      areaM2: 12.5,
      capacityPeople: 50
    })
  })

  it('handles zero and invalid people values', () => {
    const zero = makeShelter({
      capacitySource: 'people',
      areaM2: 20,
      capacityPeople: 0
    })
    expect(resolveShelterCapacity(zero, makeType())).toEqual({
      areaM2: 0,
      capacityPeople: 0
    })

    const negative = makeShelter({
      capacitySource: 'people',
      capacityPeople: -4
    })
    expect(resolveShelterCapacity(negative, makeType())).toEqual({
      areaM2: 0,
      capacityPeople: 0
    })

    const nan = makeShelter({
      capacitySource: 'people',
      capacityPeople: Number.NaN
    })
    expect(resolveShelterCapacity(nan, makeType())).toEqual({
      areaM2: 0,
      capacityPeople: 0
    })
  })

  it('keeps people capacity but derives zero area when the ratio is invalid', () => {
    const shelter = makeShelter({
      capacitySource: 'people',
      capacityPeople: 50
    })
    expect(resolveShelterCapacity(shelter, makeType({ m2PerPerson: 0 }))).toEqual({
      areaM2: 0,
      capacityPeople: 50
    })
  })

  it('does not mutate its inputs', () => {
    const shelter = makeShelter()
    const type = makeType()
    const shelterBefore = structuredClone(shelter)
    const typeBefore = structuredClone(type)

    resolveShelterCapacity(shelter, type)

    expect(shelter).toEqual(shelterBefore)
    expect(type).toEqual(typeBefore)
  })
})

describe('resolveShelterCapacity custom polygon (M11 Q7)', () => {
  const polygon = {
    kind: 'polygon' as const,
    points: [
      { x: -5, y: -5 },
      { x: 5, y: -5 },
      { x: 5, y: 5 },
      { x: -5, y: 5 }
    ]
  }

  it('uses stored capacityPeople when lower than derived for customFootprint shelters', () => {
    const shelter = makeShelter({
      capacitySource: 'area',
      areaM2: 100,
      capacityPeople: 50,
      customFootprint: polygon
    })
    expect(resolveShelterCapacity(shelter, makeType({ id: 'customPolygon' }))).toEqual({
      areaM2: 100,
      capacityPeople: 50
    })
  })

  it('clamps stored capacityPeople to derived capacity for customFootprint shelters', () => {
    const shelter = makeShelter({
      capacitySource: 'area',
      areaM2: 100,
      capacityPeople: 999,
      customFootprint: polygon
    })
    expect(resolveShelterCapacity(shelter, makeType({ id: 'customPolygon' }))).toEqual({
      areaM2: 100,
      capacityPeople: 400
    })
  })

  it('leaves standard shelters ignoring stored capacityPeople', () => {
    const shelter = makeShelter({ capacitySource: 'area', areaM2: 100, capacityPeople: 50 })
    expect(resolveShelterCapacity(shelter, makeType())).toEqual({
      areaM2: 100,
      capacityPeople: 400
    })
  })
})
