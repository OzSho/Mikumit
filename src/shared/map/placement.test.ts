import { afterEach, describe, expect, it, vi } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type { CoverageZone, Group, ID, MapNode, Shelter, ShelterType } from '../domain/types'
import {
  createCustomPolygonShelter,
  createGroupAt,
  createShelterAt,
  createZone,
  nextFreeNumber,
  nextGroupNumber,
  nextShelterNumber,
  nextZoneNumber
} from './placement'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const project = createEmptyProject()
const typesById: Record<ID, ShelterType> = Object.fromEntries(
  project.shelterTypes.map((type) => [type.id, type])
)
const settings = project.settings

const PACK_ID = '123e4567-e89b-12d3-a456-426614174000'
const BOUNDS = { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }
const KINDS = ['place', 'area', 'building', 'custom'] as const

function imageAlertNode(
  id: string,
  alert?: number,
  parentId: string | null = null,
  depth = 0
): MapNode {
  return {
    id,
    parentId,
    name: id,
    kind: KINDS[depth],
    depth,
    image: {
      src: 'maps/00000000-0000-0000-0000-000000000000.png',
      widthPx: 100,
      heightPx: 100
    },
    calibration: { pixelsPerMeter: 10 },
    ...(alert !== undefined ? { defaultAlertSeconds: alert } : {})
  }
}

function vectorAlertNode(
  id: string,
  alert?: number,
  parentId: string | null = null,
  depth = 0
): MapNode {
  return {
    id,
    parentId,
    name: id,
    kind: KINDS[depth],
    depth,
    vector: { packId: PACK_ID, bounds: BOUNDS },
    ...(alert !== undefined ? { defaultAlertSeconds: alert } : {})
  }
}

const imageRoot90 = [imageAlertNode('root', 90)]

afterEach(() => {
  vi.useRealTimers()
})

describe('createShelterAt', () => {
  it('derives capacity, radius, alert source, and identity from type and settings', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-16T12:00:00.000Z'))

    const shelter = createShelterAt({
      typeId: 'rehavam',
      type: typesById.rehavam,
      at: { x: 12.5, y: -4 },
      mapNodeId: 'building-1',
      mapNodes: [imageAlertNode('root', 90), imageAlertNode('building-1', undefined, 'root', 1)],
      settings
    })

    expect(shelter.id).toMatch(UUID_PATTERN)
    expect(shelter.typeId).toBe('rehavam')
    expect(shelter.mapNodeId).toBe('building-1')
    expect(shelter.position).toEqual({ x: 12.5, y: -4 })
    expect(shelter.capacitySource).toBe('area')
    expect(shelter.areaM2).toBe(20)
    expect(shelter.capacityPeople).toBe(80)
    expect(shelter.alertSeconds).toBe(90)
    expect(shelter.alertSource).toBe('mapDefault')
    expect(shelter.radiusMeters).toBeCloseTo(93.6, 10)
    expect(shelter.radiusIsOverride).toBe(false)
    expect(shelter.label).toBe(typesById.rehavam.name)
    expect(shelter.createdAt).toBe('2026-12-16T12:00:00.000Z')
    expect(shelter.updatedAt).toBe(shelter.createdAt)
  })

  it('falls back to settings.fallbackAlertSeconds when root alert seconds are absent', () => {
    const shelter = createShelterAt({
      typeId: 'rehavam',
      type: typesById.rehavam,
      at: { x: 0, y: 0 },
      mapNodeId: 'node',
      mapNodes: [imageAlertNode('node')],
      settings
    })

    expect(shelter.alertSeconds).toBe(60)
    expect(shelter.alertSource).toBe('mapDefault')
    expect(shelter.radiusMeters).toBeCloseTo(62.4, 10)
  })

  it('floors capacity for non-integer results', () => {
    const customType: ShelterType = {
      id: 'custom',
      name: 'סוג מותאם',
      builtIn: false,
      m2PerPerson: 0.3,
      defaultAreaM2: 10,
      footprint: { kind: 'rect', widthM: 2, heightM: 5 },
      color: '#123456'
    }

    const shelter = createShelterAt({
      typeId: 'custom',
      type: customType,
      at: { x: 0, y: 0 },
      mapNodeId: 'node',
      mapNodes: [],
      settings
    })

    expect(shelter.areaM2).toBe(10)
    expect(shelter.capacityPeople).toBe(33)
  })

  it('falls back to rect width*height when defaultAreaM2 is missing', () => {
    const rectType: ShelterType = {
      ...typesById.rehavam,
      id: 'rect-no-area',
      name: 'מלבן',
      defaultAreaM2: undefined,
      footprint: { kind: 'rect', widthM: 4, heightM: 5 }
    }

    const shelter = createShelterAt({
      typeId: 'rect-no-area',
      type: rectType,
      at: { x: 0, y: 0 },
      mapNodeId: 'node',
      mapNodes: [],
      settings
    })

    expect(shelter.areaM2).toBe(20)
    expect(shelter.capacityPeople).toBe(80)
  })

  it('throws for a polygon footprint with no defaultAreaM2', () => {
    const polygonType: ShelterType = {
      ...typesById.migunit,
      id: 'poly-no-area',
      name: 'מצולע',
      defaultAreaM2: undefined,
      footprint: {
        kind: 'polygon',
        points: [
          { x: -1, y: -1 },
          { x: 1, y: -1 },
          { x: 0, y: 1 }
        ]
      }
    }

    expect(() =>
      createShelterAt({
        typeId: 'poly-no-area',
        type: polygonType,
        at: { x: 0, y: 0 },
        mapNodeId: 'node',
        mapNodes: [],
        settings
      })
    ).toThrow(RangeError)

    expect(() =>
      createShelterAt({
        typeId: 'poly-no-area',
        type: polygonType,
        at: { x: 0, y: 0 },
        mapNodeId: 'node',
        mapNodes: [],
        settings
      })
    ).toThrow('placement.missingDefaultAreaM2')
  })

  it('generates unique UUIDs', () => {
    const a = createShelterAt({
      typeId: 'rehavam',
      type: typesById.rehavam,
      at: { x: 0, y: 0 },
      mapNodeId: 'node',
      mapNodes: [],
      settings
    })
    const b = createShelterAt({
      typeId: 'rehavam',
      type: typesById.rehavam,
      at: { x: 0, y: 0 },
      mapNodeId: 'node',
      mapNodes: [],
      settings
    })
    expect(a.id).not.toBe(b.id)
  })

  it('uses the image root default for a shelter on the root', () => {
    const shelter = createShelterAt({
      typeId: 'rehavam',
      type: typesById.rehavam,
      at: { x: 0, y: 0 },
      mapNodeId: 'root',
      mapNodes: imageRoot90,
      settings
    })

    expect(shelter.alertSeconds).toBe(90)
    expect(shelter.radiusMeters).toBeCloseTo(93.6, 10)
  })

  it('uses a vector area default (90) when the root has none', () => {
    const nodes = [vectorAlertNode('root'), vectorAlertNode('area', 90, 'root', 1)]
    const shelter = createShelterAt({
      typeId: 'rehavam',
      type: typesById.rehavam,
      at: { x: 0, y: 0 },
      mapNodeId: 'area',
      mapNodes: nodes,
      settings
    })

    expect(shelter.alertSeconds).toBe(90)
  })

  it('uses a vector area default (60) when the root has none', () => {
    const nodes = [vectorAlertNode('root'), vectorAlertNode('area', 60, 'root', 1)]
    const shelter = createShelterAt({
      typeId: 'rehavam',
      type: typesById.rehavam,
      at: { x: 0, y: 0 },
      mapNodeId: 'area',
      mapNodes: nodes,
      settings
    })

    expect(shelter.alertSeconds).toBe(60)
    expect(shelter.radiusMeters).toBeCloseTo(62.4, 10)
  })

  it('falls back to settings.fallbackAlertSeconds on a vector root with no defaults', () => {
    const nodes = [vectorAlertNode('root')]
    const shelter = createShelterAt({
      typeId: 'rehavam',
      type: typesById.rehavam,
      at: { x: 0, y: 0 },
      mapNodeId: 'root',
      mapNodes: nodes,
      settings
    })

    expect(shelter.alertSeconds).toBe(60)
  })

  it('uses the nearest vector building default over an area default', () => {
    const nodes = [
      vectorAlertNode('root'),
      vectorAlertNode('area', 90, 'root', 1),
      vectorAlertNode('building', 60, 'area', 2)
    ]
    const shelter = createShelterAt({
      typeId: 'rehavam',
      type: typesById.rehavam,
      at: { x: 0, y: 0 },
      mapNodeId: 'building',
      mapNodes: nodes,
      settings
    })

    expect(shelter.alertSeconds).toBe(60)
  })
})

describe('createGroupAt', () => {
  it('creates a group with default label, headcount 1, and copied location', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-16T12:00:00.000Z'))

    const group = createGroupAt({
      at: { x: 3, y: 4 },
      mapNodeId: 'node-1',
      nextNumber: 2
    })

    expect(group.id).toMatch(UUID_PATTERN)
    expect(group.label).toBe('קבוצה 2')
    expect(group.headcount).toBe(1)
    expect(group.location).toEqual({
      mapNodeId: 'node-1',
      position: { x: 3, y: 4 }
    })
    expect(group.createdAt).toBe('2026-12-16T12:00:00.000Z')
    expect(group.updatedAt).toBe(group.createdAt)
  })

  it('supports a custom label prefix', () => {
    const group = createGroupAt({
      at: { x: 0, y: 0 },
      mapNodeId: 'node-1',
      nextNumber: 1,
      labelPrefix: 'צוות'
    })
    expect(group.label).toBe('צוות 1')
  })
})

describe('createZone', () => {
  it('creates a zone and copies its polygon points', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 5, y: 8 }
    ]
    const zone = createZone({ name: 'אזור 1', mapNodeId: 'node-1', polygon: points })

    expect(zone.id).toMatch(UUID_PATTERN)
    expect(zone.name).toBe('אזור 1')
    expect(zone.mapNodeId).toBe('node-1')
    expect(zone.polygon).toEqual(points)

    points[0].x = 99
    expect(zone.polygon[0]).toEqual({ x: 0, y: 0 })
  })
})

describe('nextGroupNumber / nextZoneNumber', () => {
  it('fills the smallest free positive number for labels', () => {
    const groups: Group[] = [
      {
        id: 'g1',
        label: 'קבוצה 1',
        headcount: 1,
        location: { mapNodeId: 'n', position: { x: 0, y: 0 } },
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z'
      },
      {
        id: 'g3',
        label: 'קבוצה 3',
        headcount: 1,
        location: { mapNodeId: 'n', position: { x: 0, y: 0 } },
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z'
      }
    ]
    expect(nextGroupNumber(groups)).toBe(2)
    expect(nextGroupNumber([])).toBe(1)
    expect(nextGroupNumber(groups, 'צוות')).toBe(1)
  })

  it('fills the smallest free positive number for zone names', () => {
    const zones: CoverageZone[] = [
      { id: 'z2', mapNodeId: 'n', name: 'אזור 2', polygon: [] },
      { id: 'z5', mapNodeId: 'n', name: 'אזור 5', polygon: [] }
    ]
    expect(nextZoneNumber(zones)).toBe(1)

    zones.push({ id: 'z1', mapNodeId: 'n', name: 'אזור 1', polygon: [] })
    expect(nextZoneNumber(zones)).toBe(3)
    expect(nextZoneNumber(zones, 'גזרה')).toBe(1)
  })
})

describe('nextFreeNumber / nextShelterNumber', () => {
  it('fills the smallest free positive number globally across shelters', () => {
    const shelters = [
      { label: 'מקלט רווח 1' } as Shelter,
      { label: 'מקלט רווח 3' } as Shelter,
      { label: 'מקלט רווח' } as Shelter,
      { label: undefined } as Shelter
    ]
    expect(nextShelterNumber(shelters, 'מקלט רווח')).toBe(2)
    expect(nextShelterNumber([], 'מקלט רווח')).toBe(1)
    expect(nextShelterNumber([{ label: 'אחר 1' } as Shelter], 'מקלט רווח')).toBe(1)
  })

  it('escapes regex metacharacters in the prefix', () => {
    const typeName = 'מקלט (1+2).'
    const labels = [`${typeName} 1`, `${typeName} 2`, 'מקלט 112 3']
    expect(nextFreeNumber(typeName, labels)).toBe(3)
    expect(nextFreeNumber('מקלט 1+2.', ['מקלט 1+2. 1'])).toBe(2)
    expect(nextFreeNumber('a.b', ['axb 1', 'a.b 1'])).toBe(2)
  })

  it('produces numbered labels for type names containing literal (, +, and .', () => {
    const typeName = 'מקלט (1+2).'
    const tmpType: ShelterType = {
      ...typesById.rehavam,
      id: 'regex-type',
      name: typeName
    }
    const existing: Shelter[] = []
    const first = createShelterAt({
      typeId: tmpType.id,
      type: tmpType,
      at: { x: 0, y: 0 },
      mapNodeId: 'node',
      mapNodes: [],
      label: `${typeName} ${nextShelterNumber(existing, typeName)}`,
      settings
    })
    const second = createShelterAt({
      typeId: tmpType.id,
      type: tmpType,
      at: { x: 0, y: 0 },
      mapNodeId: 'node',
      mapNodes: [],
      label: `${typeName} ${nextShelterNumber([...existing, first], typeName)}`,
      settings
    })
    expect(first.label).toBe('מקלט (1+2). 1')
    expect(second.label).toBe('מקלט (1+2). 2')
  })
})

describe('createCustomPolygonShelter (M11)', () => {
  const polygonType = typesById.customPolygon

  it('creates a custom polygon shelter with centroid position and relative points', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-16T12:00:00.000Z'))

    const points = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 }
    ]
    const shelter = createCustomPolygonShelter({
      type: polygonType,
      points,
      mapNodeId: 'node-1',
      capacityPeople: 100,
      mapNodes: [imageAlertNode('node-1', 90)],
      settings,
      label: 'פוליגון מותאם 1'
    })

    expect(shelter.id).toMatch(UUID_PATTERN)
    expect(shelter.typeId).toBe('customPolygon')
    expect(shelter.mapNodeId).toBe('node-1')
    expect(shelter.position).toEqual({ x: 5, y: 5 })
    expect(shelter.customFootprint).toEqual({
      kind: 'polygon',
      points: [
        { x: -5, y: -5 },
        { x: 5, y: -5 },
        { x: 5, y: 5 },
        { x: -5, y: 5 }
      ]
    })
    expect(shelter.areaM2).toBe(100)
    expect(shelter.capacitySource).toBe('area')
    expect(shelter.capacityPeople).toBe(100)
    expect(shelter.alertSeconds).toBe(90)
    expect(shelter.alertSource).toBe('mapDefault')
    expect(shelter.radiusMeters).toBeCloseTo(93.6, 10)
    expect(shelter.radiusIsOverride).toBe(false)
    expect(shelter.label).toBe('פוליגון מותאם 1')
    expect(shelter.createdAt).toBe('2026-12-16T12:00:00.000Z')
    expect(shelter.updatedAt).toBe(shelter.createdAt)
    expect(shelter.rotationDeg).toBeUndefined()
  })

  it('falls back to settings.fallbackAlertSeconds when root alert seconds are absent', () => {
    const shelter = createCustomPolygonShelter({
      type: polygonType,
      points: [
        { x: 0, y: 0 },
        { x: 4, y: 0 },
        { x: 4, y: 4 },
        { x: 0, y: 4 }
      ],
      mapNodeId: 'node',
      capacityPeople: 10,
      mapNodes: [],
      settings,
      label: 'פוליגון מותאם 1'
    })

    expect(shelter.alertSeconds).toBe(60)
  })

  it('throws for a degenerate polygon', () => {
    expect(() =>
      createCustomPolygonShelter({
        type: polygonType,
        points: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 2, y: 0 }
        ],
        mapNodeId: 'node',
        capacityPeople: 1,
        mapNodes: [],
        settings,
        label: 'x'
      })
    ).toThrow(/invalidPolygon/)
  })

  it('throws for invalid capacity (zero, above derived, or non-integer)', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 4 },
      { x: 0, y: 4 }
    ]
    const base = {
      type: polygonType,
      points,
      mapNodeId: 'node',
      mapNodes: [],
      settings,
      label: 'x'
    }
    expect(() => createCustomPolygonShelter({ ...base, capacityPeople: 0 })).toThrow(
      /invalidCapacity/
    )
    expect(() => createCustomPolygonShelter({ ...base, capacityPeople: 65 })).toThrow(
      /invalidCapacity/
    )
    expect(() => createCustomPolygonShelter({ ...base, capacityPeople: 12.5 })).toThrow(
      /invalidCapacity/
    )
  })
})
