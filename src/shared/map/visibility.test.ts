import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type { CoverageZone, Group, ID, MapNode, Shelter, ShelterType } from '../domain/types'
import {
  groupMatchesSearch,
  matchesSearch,
  normalizeSearchQuery,
  radiusSheltersForNode,
  shelterMatchesSearch,
  visibleGroupsForNode,
  visibleSheltersForNode,
  visibleZonesForNode,
  type EntityQueryContext
} from './visibility'

const now = '2026-01-01T00:00:00.000Z'

const typesById: Record<ID, ShelterType> = Object.fromEntries(
  createEmptyProject().shelterTypes.map((type) => [type.id, type])
)

function makeShelter(id: ID, typeId: ID, mapNodeId: ID, label?: string): Shelter {
  return {
    id,
    typeId,
    mapNodeId,
    position: { x: 0, y: 0 },
    capacitySource: 'area',
    capacityPeople: 80,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 62.4,
    radiusIsOverride: false,
    label,
    createdAt: now,
    updatedAt: now
  }
}

function makeGroup(id: ID, label: string, mapNodeId: ID): Group {
  return {
    id,
    label,
    headcount: 5,
    location: { mapNodeId, position: { x: 0, y: 0 } },
    createdAt: now,
    updatedAt: now
  }
}

function makeZone(id: ID, name: string, mapNodeId: ID): CoverageZone {
  return { id, mapNodeId, name, polygon: [] }
}

function makeNode(
  id: ID,
  parentId: ID | null,
  depth: number,
  anchorOnParent?: { x: number; y: number },
  pixelsPerMeter = 10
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

const defaultNodes: MapNode[] = [
  makeNode('node-1', null, 0),
  makeNode('child-1', 'node-1', 1, { x: 10, y: 20 }),
  makeNode('grandchild-1', 'child-1', 2, { x: 1, y: 2 }),
  makeNode('uncalibrated-child', 'node-1', 1, { x: 5, y: 5 }, 0),
  makeNode('node-2', null, 0)
]

function ctx(overrides: Partial<EntityQueryContext> = {}): EntityQueryContext {
  return {
    mapNodeId: 'node-1',
    nodes: defaultNodes,
    layerVisibility: {
      shelters: true,
      groups: true,
      radiusCircles: true,
      coverageZones: true
    },
    searchQuery: '',
    ...overrides
  }
}

describe('search matching', () => {
  it('normalizes query by trimming and lowercasing', () => {
    expect(normalizeSearchQuery('  ReHaVaM  ')).toBe('rehavam')
  })

  it('matches empty query against anything and non-empty against substrings', () => {
    expect(matchesSearch(undefined, '')).toBe(true)
    expect(matchesSearch(undefined, 'x')).toBe(false)
    expect(matchesSearch('מקלט רווח', 'רווח')).toBe(true)
    expect(matchesSearch('מקלט רווח', 'מיגונית')).toBe(false)
  })

  it('shelters match label or type name; groups match label', () => {
    const labeled = makeShelter('s1', 'migunit', 'node-1', 'רווח צפוני')
    expect(shelterMatchesSearch(labeled, typesById.migunit, 'רווח')).toBe(true)
    expect(shelterMatchesSearch(labeled, typesById.migunit, 'מיגונית')).toBe(true)

    const typeOnly = makeShelter('s2', 'migunit', 'node-1')
    expect(shelterMatchesSearch(typeOnly, typesById.migunit, 'מיגונית')).toBe(true)
    expect(groupMatchesSearch(makeGroup('g1', 'צוות אלפא', 'node-1'), 'אלפא')).toBe(true)
    expect(groupMatchesSearch(makeGroup('g1', 'צוות אלפא', 'node-1'), 'ביתא')).toBe(false)
  })
})

describe('visibleSheltersForNode', () => {
  const shelters = [
    makeShelter('r1', 'rehavam', 'node-1'),
    makeShelter('m1', 'migunit', 'node-1'),
    makeShelter('r2', 'rehavam', 'node-2')
  ]

  it('intersects layer toggle and search on the active node', () => {
    expect(visibleSheltersForNode(shelters, typesById, ctx()).map((s) => s.id)).toEqual([
      'r1',
      'm1'
    ])
    expect(
      visibleSheltersForNode(shelters, typesById, ctx({ searchQuery: 'רווח' })).map((s) => s.id)
    ).toEqual(['r1'])
    expect(
      visibleSheltersForNode(
        shelters,
        typesById,
        ctx({ layerVisibility: { ...ctx().layerVisibility, shelters: false } })
      )
    ).toEqual([])
    expect(
      visibleSheltersForNode(
        shelters,
        typesById,
        ctx({
          layerVisibility: { ...ctx().layerVisibility, shelters: false },
          searchQuery: 'רווח'
        })
      )
    ).toEqual([])
    expect(visibleSheltersForNode(shelters, typesById, ctx({ mapNodeId: null }))).toEqual([])
  })

  it('aggregates descendant entities while skipping uncalibrated descendants', () => {
    const aggregated = [
      makeShelter('own', 'rehavam', 'node-1'),
      makeShelter('child', 'rehavam', 'child-1'),
      makeShelter('grandchild', 'migunit', 'grandchild-1'),
      makeShelter('uncalibrated', 'rehavam', 'uncalibrated-child'),
      makeShelter('other-root', 'rehavam', 'node-2')
    ]
    expect(visibleSheltersForNode(aggregated, typesById, ctx()).map((s) => s.id)).toEqual([
      'own',
      'child',
      'grandchild'
    ])
    expect(
      visibleSheltersForNode(aggregated, typesById, ctx({ mapNodeId: 'child-1' })).map(
        (s) => s.id
      )
    ).toEqual(['child', 'grandchild'])
    expect(
      visibleSheltersForNode(aggregated, typesById, ctx({ mapNodeId: 'grandchild-1' })).map(
        (s) => s.id
      )
    ).toEqual(['grandchild'])
  })
})

describe('visibleGroupsForNode', () => {
  const groups = [
    makeGroup('g1', 'קבוצה 1', 'node-1'),
    makeGroup('g2', 'אחרת', 'node-1'),
    makeGroup('g3', 'קבוצה 1', 'node-2')
  ]

  it('filters by toggle, search, and active node', () => {
    expect(visibleGroupsForNode(groups, ctx()).map((g) => g.id)).toEqual(['g1', 'g2'])
    expect(visibleGroupsForNode(groups, ctx({ searchQuery: 'קבוצה' })).map((g) => g.id)).toEqual([
      'g1'
    ])
    expect(
      visibleGroupsForNode(
        groups,
        ctx({ layerVisibility: { ...ctx().layerVisibility, groups: false } })
      )
    ).toEqual([])
  })

  it('aggregates descendant groups and excludes siblings/other roots', () => {
    const aggregated = [
      makeGroup('own', 'own', 'node-1'),
      makeGroup('child', 'child', 'child-1'),
      makeGroup('uncalibrated', 'uncal', 'uncalibrated-child'),
      makeGroup('other-root', 'other', 'node-2')
    ]
    expect(visibleGroupsForNode(aggregated, ctx()).map((g) => g.id)).toEqual(['own', 'child'])
    expect(
      visibleGroupsForNode(aggregated, ctx({ mapNodeId: 'child-1' })).map((g) => g.id)
    ).toEqual(['child'])
  })
})

describe('visibleZonesForNode', () => {
  const zones = [makeZone('z1', 'אזור 1', 'node-1'), makeZone('z2', 'אזור 2', 'node-2')]

  it('ignores search and filters by toggle and active node', () => {
    expect(visibleZonesForNode(zones, ctx({ searchQuery: 'שאין-כזה' })).map((z) => z.id)).toEqual([
      'z1'
    ])
    expect(
      visibleZonesForNode(
        zones,
        ctx({ layerVisibility: { ...ctx().layerVisibility, coverageZones: false } })
      )
    ).toEqual([])
  })

  it('aggregates descendant zones into ancestor nodes', () => {
    const aggregated = [
      makeZone('own', 'own', 'node-1'),
      makeZone('child', 'child', 'child-1'),
      makeZone('other', 'other', 'node-2')
    ]
    expect(visibleZonesForNode(aggregated, ctx()).map((z) => z.id)).toEqual(['own', 'child'])
  })
})

describe('radiusSheltersForNode', () => {
  const shelters = [
    makeShelter('r1', 'rehavam', 'node-1'),
    makeShelter('m1', 'migunit', 'node-1'),
    makeShelter('r2', 'rehavam', 'node-2')
  ]

  it('depends on its own toggle and search, independent of the shelters toggle', () => {
    const visibility = ctx().layerVisibility
    expect(
      radiusSheltersForNode(
        shelters,
        typesById,
        ctx({ layerVisibility: { ...visibility, shelters: false } })
      ).map((s) => s.id)
    ).toEqual(['r1', 'm1'])
    expect(
      radiusSheltersForNode(shelters, typesById, ctx({ searchQuery: 'רווח' })).map((s) => s.id)
    ).toEqual(['r1'])
    expect(
      radiusSheltersForNode(
        shelters,
        typesById,
        ctx({ layerVisibility: { ...visibility, radiusCircles: false } })
      )
    ).toEqual([])
  })

  it('aggregates descendant shelters for radius rendering', () => {
    const aggregated = [
      makeShelter('own', 'rehavam', 'node-1'),
      makeShelter('child', 'rehavam', 'child-1'),
      makeShelter('uncalibrated', 'rehavam', 'uncalibrated-child'),
      makeShelter('other', 'rehavam', 'node-2')
    ]
    expect(radiusSheltersForNode(aggregated, typesById, ctx()).map((s) => s.id)).toEqual([
      'own',
      'child'
    ])
  })
})
