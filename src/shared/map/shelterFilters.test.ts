import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type {
  Assignment,
  ID,
  MapNode,
  Shelter,
  ShelterType,
  ShelterUtilization
} from '../domain/types'
import { buildShelterUtilizations, filterShelters } from './shelterFilters'

const now = '2026-01-01T00:00:00.000Z'

const typesById: Record<ID, ShelterType> = Object.fromEntries(
  createEmptyProject().shelterTypes.map((type) => [type.id, type])
)

function shelter(id: ID, typeId: ID, mapNodeId: ID, label?: string): Shelter {
  return {
    id,
    typeId,
    mapNodeId,
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople: 100,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 62.4,
    radiusIsOverride: false,
    label,
    createdAt: now,
    updatedAt: now
  }
}

function util(
  shelterId: ID,
  overrides: Partial<ShelterUtilization> = {}
): ShelterUtilization {
  return {
    shelterId,
    capacityPeople: 100,
    assignedPeakPeople: 0,
    utilizationPercent: 0,
    isOverCapacity: false,
    fullAtAllTimes: false,
    hasFreeCapacityAtAllTimes: true,
    freeSlots: [],
    ...overrides
  }
}

function makeNode(
  id: ID,
  parentId: ID | null,
  depth: number,
  pixelsPerMeter = 10,
  anchorOnParent?: { x: number; y: number }
): MapNode {
  return {
    id,
    parentId,
    name: id,
    kind: depth === 0 ? 'place' : 'area',
    depth,
    image: {
      src: 'maps/00000000-0000-0000-0000-000000000000.png',
      widthPx: 100,
      heightPx: 100
    },
    calibration: { pixelsPerMeter },
    ...(anchorOnParent !== undefined ? { anchorOnParent } : {})
  }
}

const nodes: MapNode[] = [
  makeNode('node-1', null, 0),
  makeNode('child-1', 'node-1', 1, 10, { x: 0, y: 0 }),
  makeNode('uncalibrated', 'node-1', 1, 0, { x: 0, y: 0 }),
  makeNode('node-2', null, 0)
]

const baseOptions = {
  searchQuery: '',
  full: false,
  available: false,
  activeNodeId: 'node-1',
  nodes,
  typesById
}

describe('filterShelters', () => {
  const shelters = [
    shelter('full-over', 'rehavam', 'node-1', 'מלא חסר'),
    shelter('full-all', 'rehavam', 'node-1', 'מלא תמיד'),
    shelter('free-all', 'migunit', 'node-1', 'פנוי תמיד'),
    shelter('partial', 'migunit', 'node-1', 'חלקי'),
    shelter('other-node', 'rehavam', 'node-2', 'אחר')
  ]
  const utilizations: Record<ID, ShelterUtilization> = {
    'full-over': util('full-over', {
      assignedPeakPeople: 120,
      utilizationPercent: 120,
      isOverCapacity: true,
      hasFreeCapacityAtAllTimes: false
    }),
    'full-all': util('full-all', {
      assignedPeakPeople: 100,
      utilizationPercent: 100,
      fullAtAllTimes: true,
      hasFreeCapacityAtAllTimes: false
    }),
    'free-all': util('free-all', {
      assignedPeakPeople: 50,
      utilizationPercent: 50,
      hasFreeCapacityAtAllTimes: true
    }),
    partial: util('partial', {
      assignedPeakPeople: 90,
      utilizationPercent: 90,
      hasFreeCapacityAtAllTimes: false
    })
  }

  it('filters by active node and search on label or type name', () => {
    expect(filterShelters(shelters, utilizations, baseOptions).map((item) => item.id)).toEqual([
      'full-over',
      'full-all',
      'free-all',
      'partial'
    ])
    expect(
      filterShelters(shelters, utilizations, {
        ...baseOptions,
        searchQuery: 'מלא חסר'
      }).map((item) => item.id)
    ).toEqual(['full-over'])
    expect(
      filterShelters(shelters, utilizations, {
        ...baseOptions,
        searchQuery: 'מיגונית'
      }).map((item) => item.id)
    ).toEqual(['free-all', 'partial'])
    expect(filterShelters(shelters, utilizations, { ...baseOptions, activeNodeId: null })).toEqual(
      []
    )
  })

  it('picks full shelters matching overcapacity OR fullAtAllTimes', () => {
    expect(
      filterShelters(shelters, utilizations, { ...baseOptions, full: true }).map(
        (item) => item.id
      )
    ).toEqual(['full-over', 'full-all'])
  })

  it('picks available shelters matching hasFreeCapacityAtAllTimes OR util < 100', () => {
    expect(
      filterShelters(shelters, utilizations, { ...baseOptions, available: true }).map(
        (item) => item.id
      )
    ).toEqual(['free-all', 'partial'])
  })

  it('unions full and available when both filters are on', () => {
    expect(
      filterShelters(shelters, utilizations, {
        ...baseOptions,
        full: true,
        available: true
      }).map((item) => item.id)
    ).toEqual(['full-over', 'full-all', 'free-all', 'partial'])
  })

  it('hides shelters with missing utilization when a filter is active', () => {
    expect(
      filterShelters(shelters, {}, { ...baseOptions, full: true })
    ).toEqual([])
    expect(filterShelters(shelters, {}, baseOptions)).toHaveLength(4)
  })

  it('aggregates descendant shelters and skips uncalibrated descendants', () => {
    const aggregated = [
      ...shelters,
      shelter('child-shelter', 'rehavam', 'child-1', 'ילד'),
      shelter('uncalibrated-shelter', 'rehavam', 'uncalibrated', 'לא מכוייל')
    ]
    expect(filterShelters(aggregated, {}, baseOptions).map((item) => item.id)).toEqual([
      'full-over',
      'full-all',
      'free-all',
      'partial',
      'child-shelter'
    ])
    expect(
      filterShelters(aggregated, {}, { ...baseOptions, activeNodeId: 'child-1' }).map(
        (item) => item.id
      )
    ).toEqual(['child-shelter'])
  })
})

describe('buildShelterUtilizations', () => {
  it('computes M2 shelter utilization for shelters with a known type', () => {
    const shelterRow = shelter('s1', 'rehavam', 'node-1')
    shelterRow.capacityPeople = 4
    const assignment: Assignment = {
      id: 'a1',
      groupId: 'g1',
      shelterId: 's1',
      count: 5,
      timeWindows: [{ startMinute: 480, endMinute: 840 }],
      createdAt: now,
      updatedAt: now
    }
    const result = buildShelterUtilizations(
      [shelterRow, shelter('unknown-type', 'missing', 'node-1')],
      [assignment],
      typesById
    )

    expect(result.s1.isOverCapacity).toBe(true)
    expect(result.s1.assignedPeakPeople).toBe(5)
    expect(result['unknown-type']).toBeUndefined()
  })
})
