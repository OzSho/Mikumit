import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type {
  AlertZone,
  Assignment,
  CoverageZone,
  Group,
  MapNode,
  ProjectData,
  Shelter,
  ShelterType
} from '../domain/types'
import { deepEqual, planMerge } from './mergeProject'

const NOW = '2026-01-01T00:00:00.000Z'
const SRC = 'maps/123e4567-e89b-12d3-a456-426614174000.png'

function emptyProject(): ProjectData {
  const project = createEmptyProject()
  project.shelterTypes = []
  return project
}

function makeShelter(id: string, overrides: Partial<Shelter> = {}): Shelter {
  return {
    id,
    typeId: 't1',
    mapNodeId: 'node-1',
    position: { x: 1, y: 2 },
    capacitySource: 'area',
    areaM2: 20,
    capacityPeople: 80,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 62.4,
    radiusIsOverride: false,
    label: `מקלט ${id}`,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides
  }
}

function makeGroup(id: string, overrides: Partial<Group> = {}): Group {
  return {
    id,
    label: `קבוצה ${id}`,
    headcount: 10,
    location: { mapNodeId: 'node-1', position: { x: 3, y: 4 } },
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides
  }
}

function makeAssignment(id: string, overrides: Partial<Assignment> = {}): Assignment {
  return {
    id,
    groupId: 'g1',
    shelterId: 's1',
    count: 5,
    timeWindows: [{ startMinute: 0, endMinute: 1439 }],
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides
  }
}

function makeCoverageZone(id: string, overrides: Partial<CoverageZone> = {}): CoverageZone {
  return {
    id,
    mapNodeId: 'node-1',
    name: `אזור ${id}`,
    polygon: [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 0, y: 10 }
    ],
    ...overrides
  }
}

function makeAlertZone(id: string, overrides: Partial<AlertZone> = {}): AlertZone {
  return {
    id,
    name: `אזור התראה ${id}`,
    alertSeconds: 90,
    polygon: [
      { lat: 31.7, lng: 35.2 },
      { lat: 31.8, lng: 35.2 },
      { lat: 31.7, lng: 35.3 }
    ],
    ...overrides
  }
}

function makeType(id: string, overrides: Partial<ShelterType> = {}): ShelterType {
  return {
    id,
    name: `סוג ${id}`,
    builtIn: false,
    m2PerPerson: 0.25,
    defaultAreaM2: 9,
    footprint: { kind: 'rect', widthM: 3, heightM: 3 },
    color: '#1565C0',
    ...overrides
  }
}

function makeNode(
  id: string,
  parentId: string | null = null,
  overrides: Partial<MapNode> = {}
): MapNode {
  return {
    id,
    parentId,
    name: `מפה ${id}`,
    kind: parentId === null ? 'place' : 'area',
    depth: parentId === null ? 0 : 1,
    image: { src: SRC, widthPx: 100, heightPx: 80 },
    calibration: { pixelsPerMeter: 10 },
    ...overrides
  }
}

function populateFull(project: ProjectData): ProjectData {
  project.shelterTypes = [makeType('t1')]
  project.shelters = [makeShelter('s1')]
  project.groups = [makeGroup('g1')]
  project.assignments = [makeAssignment('a1')]
  project.coverageZones = [makeCoverageZone('z1')]
  project.alertZones = [makeAlertZone('az1')]
  project.mapNodes = [makeNode('node-1')]
  return project
}

describe('deepEqual', () => {
  it('treats nested objects with different key order as equal', () => {
    expect(deepEqual({ a: { x: 1, y: 2 } }, { a: { y: 2, x: 1 } })).toBe(true)
    expect(deepEqual({ arr: [{ x: 1, y: 2 }] }, { arr: [{ y: 2, x: 1 }] })).toBe(true)
  })

  it('does not reorder arrays', () => {
    expect(deepEqual({ arr: [1, 2] }, { arr: [2, 1] })).toBe(false)
    expect(deepEqual({ arr: [{ x: 1 }, { y: 2 }] }, { arr: [{ y: 2 }, { x: 1 }] })).toBe(false)
  })
})

describe('planMerge', () => {
  it('adds all incoming entities when there is no overlap', () => {
    const local = emptyProject()
    const incoming = populateFull(emptyProject())
    incoming.mapNodes = [makeNode('node-1', null, { defaultAlertSeconds: 60 })]
    incoming.activeMapNodeId = 'node-1'

    const plan = planMerge(local, incoming)

    expect(plan.conflicts).toEqual([])
    expect(plan.addedCounts).toEqual({
      shelterTypes: 1,
      shelters: 1,
      groups: 1,
      assignments: 1,
      coverageZones: 1,
      alertZones: 1,
      mapNodes: 1
    })
    expect(plan.unchangedCounts).toEqual({
      shelterTypes: 0,
      shelters: 0,
      groups: 0,
      assignments: 0,
      coverageZones: 0,
      alertZones: 0,
      mapNodes: 0
    })
    expect(plan.merged.shelterTypes).toEqual(incoming.shelterTypes)
    expect(plan.merged.shelters).toEqual(incoming.shelters)
    expect(plan.merged.groups).toEqual(incoming.groups)
    expect(plan.merged.assignments).toEqual(incoming.assignments)
    expect(plan.merged.coverageZones).toEqual(incoming.coverageZones)
    expect(plan.merged.alertZones).toEqual(incoming.alertZones)
    expect(plan.merged.mapNodes).toEqual(incoming.mapNodes)
    expect(plan.merged.activeMapNodeId).toBe('node-1')
  })

  it('treats exact duplicates as no-op, including reordered nested keys', () => {
    const local = emptyProject()
    local.shelters = [makeShelter('s1', { position: { x: 1, y: 2 } })]
    const incoming = emptyProject()
    incoming.shelters = [
      makeShelter('s1', { position: { y: 2, x: 1 } as unknown as Shelter['position'] })
    ]

    const plan = planMerge(local, incoming)

    expect(plan.conflicts).toEqual([])
    expect(plan.addedCounts.shelters).toBe(0)
    expect(plan.unchangedCounts.shelters).toBe(1)
    expect(plan.merged.shelters).toHaveLength(1)
    expect(plan.merged.shelters[0]).toBe(local.shelters[0])
  })

  it('records a conflict for same-id-different-content and keeps the local entity', () => {
    const local = emptyProject()
    const localShelter = makeShelter('s1', { label: 'מקומי' })
    local.shelters = [localShelter]
    const incoming = emptyProject()
    incoming.shelters = [makeShelter('s1', { label: 'נכנס' })]

    const plan = planMerge(local, incoming)

    expect(plan.conflicts).toEqual([
      { kind: 'shelters', id: 's1', localLabel: 'מקומי', incomingLabel: 'נכנס' }
    ])
    expect(plan.addedCounts.shelters).toBe(0)
    expect(plan.unchangedCounts.shelters).toBe(0)
    expect(plan.merged.shelters).toEqual([localShelter])
  })

  it('handles mixed overlap across entity kinds and keeps local-only entities', () => {
    const local = emptyProject()
    const equal = makeGroup('g1')
    const localOnly = makeGroup('g-local')
    const conflictedLocal = makeShelter('s2', { label: 'מקומית' })
    local.groups = [equal, localOnly]
    local.shelters = [conflictedLocal]
    local.alertZones = [makeAlertZone('az-equal')]

    const incoming = emptyProject()
    incoming.groups = [makeGroup('g1'), makeGroup('g-new')]
    incoming.shelters = [makeShelter('s2', { label: 'נכנסת' }), makeShelter('s-new')]
    incoming.alertZones = [makeAlertZone('az-equal'), makeAlertZone('az-new')]
    incoming.assignments = [makeAssignment('a-new')]

    const plan = planMerge(local, incoming)

    expect(plan.merged.groups.map((group) => group.id)).toEqual(['g1', 'g-local', 'g-new'])
    expect(plan.merged.shelters.map((shelter) => shelter.id)).toEqual(['s2', 's-new'])
    expect(plan.merged.shelters[0].label).toBe('מקומית')
    expect(plan.merged.alertZones.map((zone) => zone.id)).toEqual(['az-equal', 'az-new'])
    expect(plan.merged.assignments.map((assignment) => assignment.id)).toEqual(['a-new'])
    expect(plan.addedCounts.groups).toBe(1)
    expect(plan.unchangedCounts.groups).toBe(1)
    expect(plan.addedCounts.shelters).toBe(1)
    expect(plan.addedCounts.alertZones).toBe(1)
    expect(plan.unchangedCounts.alertZones).toBe(1)
    expect(plan.conflicts).toEqual([
      { kind: 'shelters', id: 's2', localLabel: 'מקומית', incomingLabel: 'נכנסת' }
    ])
  })

  it('keeps local meta and settings', () => {
    const local = emptyProject()
    local.meta = { name: 'מקומי', createdAt: NOW, updatedAt: NOW }
    local.settings = { ...local.settings, walkSpeedMps: 1.3, fallbackAlertSeconds: 60 }

    const incoming = emptyProject()
    incoming.meta = {
      name: 'נכנס',
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-02T00:00:00.000Z'
    }
    incoming.settings = { ...incoming.settings, walkSpeedMps: 9, fallbackAlertSeconds: 5 }

    const plan = planMerge(local, incoming)

    expect(plan.merged.meta).toBe(local.meta)
    expect(plan.merged.settings).toBe(local.settings)
    expect(plan.merged.meta.name).toBe('מקומי')
    expect(plan.merged.settings.walkSpeedMps).toBe(1.3)
    expect(plan.conflicts).toEqual([])
  })

  it('keeps local activeMapNodeId when it exists in the merged map nodes', () => {
    const local = emptyProject()
    local.mapNodes = [makeNode('root'), makeNode('child', 'root')]
    local.activeMapNodeId = 'child'
    const incoming = emptyProject()
    incoming.mapNodes = [makeNode('new-node', 'root')]
    incoming.activeMapNodeId = 'new-node'

    const plan = planMerge(local, incoming)

    expect(plan.merged.mapNodes.map((node) => node.id)).toEqual(['root', 'child', 'new-node'])
    expect(plan.merged.activeMapNodeId).toBe('child')
  })

  it('falls back to the root when local activeMapNodeId is missing or null', () => {
    const local = emptyProject()
    local.mapNodes = [makeNode('root'), makeNode('child', 'root')]
    local.activeMapNodeId = 'missing'
    const incoming = emptyProject()
    incoming.activeMapNodeId = 'ignored'

    const missingPlan = planMerge(local, incoming)
    expect(missingPlan.merged.activeMapNodeId).toBe('root')

    local.activeMapNodeId = null
    const nullPlan = planMerge(local, incoming)
    expect(nullPlan.merged.activeMapNodeId).toBe('root')

    const emptyPlan = planMerge(emptyProject(), emptyProject())
    expect(emptyPlan.merged.activeMapNodeId).toBeNull()
  })

  it('uses root from merged nodes when local project has no active node and incoming adds nodes', () => {
    const local = emptyProject()
    local.activeMapNodeId = null
    const incoming = emptyProject()
    incoming.mapNodes = [makeNode('incoming-root'), makeNode('incoming-child', 'incoming-root')]
    incoming.activeMapNodeId = 'incoming-child'

    const plan = planMerge(local, incoming)

    expect(plan.merged.activeMapNodeId).toBe('incoming-root')
  })

  it('treats array order as significant in equality checks', () => {
    const local = emptyProject()
    local.assignments = [
      makeAssignment('a1', {
        timeWindows: [
          { startMinute: 0, endMinute: 60 },
          { startMinute: 60, endMinute: 120 }
        ]
      })
    ]
    const incoming = emptyProject()
    incoming.assignments = [
      makeAssignment('a1', {
        timeWindows: [
          { startMinute: 60, endMinute: 120 },
          { startMinute: 0, endMinute: 60 }
        ]
      })
    ]

    const plan = planMerge(local, incoming)

    expect(plan.conflicts).toHaveLength(1)
    expect(plan.conflicts[0]).toMatchObject({ kind: 'assignments', id: 'a1' })
    expect(plan.conflicts[0].localLabel).toBeUndefined()
    expect(plan.conflicts[0].incomingLabel).toBeUndefined()
  })

  it('labels conflicts for all named entity kinds', () => {
    const local = emptyProject()
    local.shelterTypes = [makeType('t1', { name: 'סוג מקומי' })]
    local.coverageZones = [makeCoverageZone('z1', { name: 'אזור מקומי' })]
    local.alertZones = [makeAlertZone('az1', { name: 'התראה מקומית' })]
    local.mapNodes = [makeNode('n1', null, { name: 'מפה מקומית' })]

    const incoming = emptyProject()
    incoming.shelterTypes = [makeType('t1', { name: 'סוג נכנס' })]
    incoming.coverageZones = [makeCoverageZone('z1', { name: 'אזור נכנס' })]
    incoming.alertZones = [makeAlertZone('az1', { name: 'התראה נכנסת' })]
    incoming.mapNodes = [makeNode('n1', null, { name: 'מפה נכנסת' })]

    const plan = planMerge(local, incoming)

    expect(plan.conflicts).toEqual([
      { kind: 'shelterTypes', id: 't1', localLabel: 'סוג מקומי', incomingLabel: 'סוג נכנס' },
      {
        kind: 'coverageZones',
        id: 'z1',
        localLabel: 'אזור מקומי',
        incomingLabel: 'אזור נכנס'
      },
      {
        kind: 'alertZones',
        id: 'az1',
        localLabel: 'התראה מקומית',
        incomingLabel: 'התראה נכנסת'
      },
      { kind: 'mapNodes', id: 'n1', localLabel: 'מפה מקומית', incomingLabel: 'מפה נכנסת' }
    ])
  })
})
