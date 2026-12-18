import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type {
  Assignment,
  CoverageZone,
  Group,
  MapNode,
  ProjectData,
  Shelter
} from '../domain/types'
import { canDeleteMapNode, deleteMapNodeSubtree, planDeleteMapNode } from './deleteMapNode'

function makeNode(id: string, parentId: string | null, depth: number): MapNode {
  const kinds = ['place', 'area', 'building', 'custom'] as const
  return {
    id,
    parentId,
    name: id,
    kind: kinds[depth],
    depth,
    image: {
      src: 'maps/00000000-0000-0000-0000-000000000000.png',
      widthPx: 100,
      heightPx: 100
    },
    calibration: { pixelsPerMeter: 10 }
  }
}

function makeProject(): ProjectData {
  const project = createEmptyProject()
  project.mapNodes = [
    makeNode('root', null, 0),
    makeNode('area', 'root', 1),
    makeNode('building', 'area', 2),
    makeNode('detail', 'building', 3)
  ]
  project.activeMapNodeId = 'detail'
  return project
}

const now = '2026-01-01T00:00:00.000Z'

function fixtureWithReferences(): ProjectData {
  const project = makeProject()
  const shelter: Shelter = {
    id: 's1',
    typeId: 'rehavam',
    mapNodeId: 'building',
    position: { x: 1, y: 1 },
    capacitySource: 'people',
    capacityPeople: 4,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 62.4,
    radiusIsOverride: false,
    createdAt: now,
    updatedAt: now
  }
  const group: Group = {
    id: 'g1',
    label: 'קבוצה',
    headcount: 10,
    location: { mapNodeId: 'area', position: { x: 2, y: 2 } },
    createdAt: now,
    updatedAt: now
  }
  const zone: CoverageZone = {
    id: 'z1',
    mapNodeId: 'area',
    name: 'אזור 1',
    polygon: [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 0, y: 5 }
    ]
  }
  const assignment: Assignment = {
    id: 'a1',
    groupId: 'g1',
    shelterId: 's1',
    count: 5,
    timeWindows: [{ startMinute: 480, endMinute: 840 }],
    createdAt: now,
    updatedAt: now
  }
  project.shelters = [shelter]
  project.groups = [group]
  project.coverageZones = [zone]
  project.assignments = [assignment]
  return project
}

describe('canDeleteMapNode', () => {
  it('allows roots and descendants', () => {
    expect(canDeleteMapNode(makeNode('root', null, 0))).toEqual({ allowed: true })
    expect(canDeleteMapNode(makeNode('area', 'root', 1))).toEqual({ allowed: true })
  })
})

describe('planDeleteMapNode', () => {
  it('collects the subtree, cascade counts, and picks the surviving parent as active', () => {
    const project = fixtureWithReferences()
    const plan = planDeleteMapNode(project, 'area')

    expect(plan).not.toBeNull()
    expect([...(plan?.deletedIds ?? [])].sort()).toEqual(['area', 'building', 'detail'])
    expect(plan?.references).toEqual({
      nodes: 3,
      shelters: 1,
      groups: 1,
      coverageZones: 1,
      assignments: 1,
      total: 4
    })
    expect(plan?.nextActiveNodeId).toBe('root')
  })

  it('returns null for an unknown node', () => {
    expect(planDeleteMapNode(makeProject(), 'missing')).toBeNull()
  })

  it('plans a root deletion and returns a null active node when it is the last root', () => {
    const project = fixtureWithReferences()
    const plan = planDeleteMapNode(project, 'root')

    expect(plan).not.toBeNull()
    expect([...(plan?.deletedIds ?? [])].sort()).toEqual(['area', 'building', 'detail', 'root'])
    expect(plan?.nextActiveNodeId).toBeNull()
  })

  it('picks another remaining root when deleting one of multiple roots', () => {
    const project = makeProject()
    project.mapNodes.push(makeNode('root2', null, 0))
    project.activeMapNodeId = 'root'

    const plan = planDeleteMapNode(project, 'root')
    expect(plan?.nextActiveNodeId).toBe('root2')
  })
})

describe('deleteMapNodeSubtree', () => {
  it('removes the subtree and cascades shelters, groups, zones, and assignments', () => {
    const project = fixtureWithReferences()
    const result = deleteMapNodeSubtree(project, 'area')

    expect(result).not.toBeNull()
    expect(result?.nextActiveNodeId).toBe('root')
    expect(result?.project.mapNodes.map((node) => node.id)).toEqual(['root'])
    expect(result?.project.activeMapNodeId).toBe('root')
    expect(result?.project.shelters).toEqual([])
    expect(result?.project.groups).toEqual([])
    expect(result?.project.coverageZones).toEqual([])
    expect(result?.project.assignments).toEqual([])
  })

  it('keeps entities and assignments outside the deleted subtree', () => {
    const project = fixtureWithReferences()
    project.shelters.push({
      id: 's2',
      typeId: 'migunit',
      mapNodeId: 'root',
      position: { x: 0, y: 0 },
      capacitySource: 'people',
      capacityPeople: 5,
      alertSeconds: 60,
      alertSource: 'mapDefault',
      radiusMeters: 62.4,
      radiusIsOverride: false,
      createdAt: now,
      updatedAt: now
    })
    project.assignments.push({
      id: 'a2',
      groupId: 'g-keep',
      shelterId: 's2',
      count: 1,
      timeWindows: [{ startMinute: 0, endMinute: 0 }],
      createdAt: now,
      updatedAt: now
    })

    const result = deleteMapNodeSubtree(project, 'area')
    expect(result?.project.shelters.map((shelter) => shelter.id)).toEqual(['s2'])
    expect(result?.project.assignments.map((assignment) => assignment.id)).toEqual(['a2'])
  })

  it('deletes a root subtree, cascades node-tied entities, and keeps shelter types', () => {
    const project = fixtureWithReferences()
    const result = deleteMapNodeSubtree(project, 'root')

    expect(result).not.toBeNull()
    expect(result?.nextActiveNodeId).toBeNull()
    expect(result?.project.mapNodes).toEqual([])
    expect(result?.project.activeMapNodeId).toBeNull()
    expect(result?.project.shelters).toEqual([])
    expect(result?.project.groups).toEqual([])
    expect(result?.project.coverageZones).toEqual([])
    expect(result?.project.assignments).toEqual([])
    expect(result?.project.shelterTypes).toEqual(project.shelterTypes)
  })
})
