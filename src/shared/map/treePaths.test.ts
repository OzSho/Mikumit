import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type { Assignment, CoverageZone, Group, MapNode, Shelter } from '../domain/types'
import {
  buildBreadcrumb,
  canAddChild,
  childrenOf,
  collectSubtreeIds,
  countNodeReferences,
  kindForDepth,
  rootOf
} from './treePaths'

function makeNode(
  id: string,
  parentId: string | null,
  depth: number,
  pixelsPerMeter = 10
): MapNode {
  return {
    id,
    parentId,
    name: id,
    kind: kindForDepth(depth),
    depth,
    image: {
      src: `maps/00000000-0000-0000-0000-000000000000.png`,
      widthPx: 100,
      heightPx: 100
    },
    calibration: { pixelsPerMeter }
  }
}

describe('kindForDepth', () => {
  it('maps depths 0..3 to place, area, building, custom', () => {
    expect(kindForDepth(0)).toBe('place')
    expect(kindForDepth(1)).toBe('area')
    expect(kindForDepth(2)).toBe('building')
    expect(kindForDepth(3)).toBe('custom')
  })

  it('throws for out-of-range or non-integer depths', () => {
    expect(() => kindForDepth(-1)).toThrow(/map\.invalidDepth/)
    expect(() => kindForDepth(4)).toThrow(/map\.invalidDepth/)
    expect(() => kindForDepth(1.5)).toThrow(/map\.invalidDepth/)
  })
})

describe('childrenOf', () => {
  const nodes = [
    makeNode('root', null, 0),
    makeNode('area1', 'root', 1),
    makeNode('area2', 'root', 1),
    makeNode('building1', 'area1', 2)
  ]

  it('returns roots when parentId is null and preserves node order', () => {
    expect(childrenOf(nodes, null).map((node) => node.id)).toEqual(['root'])
    expect(childrenOf(nodes, 'root').map((node) => node.id)).toEqual(['area1', 'area2'])
    expect(childrenOf(nodes, 'area1').map((node) => node.id)).toEqual(['building1'])
  })

  it('returns an empty list for an unknown parent', () => {
    expect(childrenOf(nodes, 'missing')).toEqual([])
  })
})

describe('buildBreadcrumb', () => {
  const nodes = [
    makeNode('root', null, 0),
    makeNode('area', 'root', 1),
    makeNode('building', 'area', 2),
    makeNode('detail', 'building', 3)
  ]

  it('returns root-to-current path', () => {
    expect(buildBreadcrumb(nodes, 'detail').map((node) => node.id)).toEqual([
      'root',
      'area',
      'building',
      'detail'
    ])
  })

  it('returns an empty path for an unknown node', () => {
    expect(buildBreadcrumb(nodes, 'missing')).toEqual([])
  })

  it('stops defensively at a missing parent link', () => {
    const orphan = [makeNode('a', 'missing', 1), makeNode('b', 'a', 2)]
    expect(buildBreadcrumb(orphan, 'b').map((node) => node.id)).toEqual(['a', 'b'])
  })

  it('does not loop forever on a parent cycle', () => {
    const cycle = [makeNode('a', 'b', 1), makeNode('b', 'a', 1)]
    expect(buildBreadcrumb(cycle, 'a').map((node) => node.id)).toEqual(['b', 'a'])
  })
})

describe('rootOf', () => {
  it('finds the root of a single-root chain', () => {
    const nodes = [makeNode('root', null, 0), makeNode('area', 'root', 1)]
    expect(rootOf(nodes, 'area').id).toBe('root')
    expect(rootOf(nodes, 'root').id).toBe('root')
  })

  it('returns the topmost reachable node when a parent link is missing', () => {
    const nodes = [makeNode('orphan', 'missing', 1), makeNode('child', 'orphan', 2)]
    expect(rootOf(nodes, 'child').id).toBe('orphan')
  })

  it('throws for an unknown node id', () => {
    expect(() => rootOf([makeNode('root', null, 0)], 'missing')).toThrow(/map\.nodeNotFound/)
  })

  it('cuts cycles without looping forever', () => {
    const nodes = [makeNode('a', 'b', 1), makeNode('b', 'a', 1)]
    expect(['a', 'b']).toContain(rootOf(nodes, 'a').id)
  })

  it('resolves the topmost node independently for each root', () => {
    const nodes = [
      makeNode('root-a', null, 0),
      makeNode('area-a', 'root-a', 1),
      makeNode('root-b', null, 0),
      makeNode('building-b', 'root-b', 1)
    ]
    expect(rootOf(nodes, 'area-a').id).toBe('root-a')
    expect(rootOf(nodes, 'building-b').id).toBe('root-b')
  })
})

describe('canAddChild', () => {
  it('allows a calibrated node below max depth', () => {
    expect(canAddChild(makeNode('area', 'root', 1))).toEqual({ allowed: true })
    expect(canAddChild(makeNode('root', null, 0))).toEqual({ allowed: true })
  })

  it('blocks at depth 3 with the depth-limit reason', () => {
    expect(canAddChild(makeNode('detail', 'building', 3))).toEqual({
      allowed: false,
      reason: 'map.depthLimit'
    })
  })

  it('blocks on an uncalibrated parent', () => {
    expect(canAddChild(makeNode('area', 'root', 1, 0))).toEqual({
      allowed: false,
      reason: 'map.parentUncalibrated'
    })
    expect(canAddChild(makeNode('area', 'root', 1, Number.NaN))).toEqual({
      allowed: false,
      reason: 'map.parentUncalibrated'
    })
  })

  it('allows vector parents even without calibration', () => {
    const vectorParent: MapNode = {
      id: 'vector-root',
      parentId: null,
      name: 'vector',
      kind: 'place',
      depth: 0,
      vector: {
        packId: '123e4567-e89b-12d3-a456-426614174000',
        bounds: { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }
      }
    }
    expect(canAddChild(vectorParent)).toEqual({ allowed: true })
  })

  it('reports the depth limit before calibration status', () => {
    expect(canAddChild(makeNode('detail', 'building', 3, 0))).toEqual({
      allowed: false,
      reason: 'map.depthLimit'
    })
  })
})

describe('collectSubtreeIds', () => {
  const nodes = [
    makeNode('root', null, 0),
    makeNode('area', 'root', 1),
    makeNode('building', 'area', 2),
    makeNode('other', 'root', 1)
  ]

  it('collects the node and all descendants', () => {
    expect([...collectSubtreeIds(nodes, 'area')].sort()).toEqual(['area', 'building'])
    expect([...collectSubtreeIds(nodes, 'root')].sort()).toEqual([
      'area',
      'building',
      'other',
      'root'
    ])
  })

  it('returns an empty set for an unknown node', () => {
    expect(collectSubtreeIds(nodes, 'missing').size).toBe(0)
  })

  it('handles parent cycles without looping forever', () => {
    const cycle = [makeNode('a', 'b', 1), makeNode('b', 'a', 1)]
    expect([...collectSubtreeIds(cycle, 'a')].sort()).toEqual(['a', 'b'])
  })
})

describe('countNodeReferences', () => {
  const now = '2026-01-01T00:00:00.000Z'
  const shelter = (id: string, mapNodeId: string): Shelter => ({
    id,
    typeId: 'rehavam',
    mapNodeId,
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople: 4,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 62.4,
    radiusIsOverride: false,
    createdAt: now,
    updatedAt: now
  })
  const group = (id: string, mapNodeId: string): Group => ({
    id,
    label: id,
    headcount: 10,
    location: { mapNodeId, position: { x: 0, y: 0 } },
    createdAt: now,
    updatedAt: now
  })
  const zone = (id: string, mapNodeId: string): CoverageZone => ({
    id,
    mapNodeId,
    name: id,
    polygon: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 }
    ]
  })

  it('counts nodes, shelters, groups, coverage zones, and affected assignments', () => {
    const project = createEmptyProject()
    project.mapNodes = [
      makeNode('root', null, 0),
      makeNode('area', 'root', 1),
      makeNode('building', 'area', 2)
    ]
    project.shelters.push(shelter('s1', 'area'), shelter('s2', 'keep'))
    project.groups.push(group('g1', 'building'))
    project.coverageZones.push(zone('z1', 'area'), zone('z2', 'keep'))
    const assignment: Assignment = {
      id: 'a1',
      groupId: 'g1',
      shelterId: 's1',
      count: 5,
      timeWindows: [{ startMinute: 480, endMinute: 840 }],
      createdAt: now,
      updatedAt: now
    }
    project.assignments.push(assignment)

    const counts = countNodeReferences(project, new Set(['area', 'building']))
    expect(counts).toEqual({
      nodes: 2,
      shelters: 1,
      groups: 1,
      coverageZones: 1,
      assignments: 1,
      total: 4
    })
  })

  it('returns zeros when there are no references', () => {
    const project = createEmptyProject()
    project.shelters.push(shelter('s1', 'keep'))
    expect(countNodeReferences(project, new Set(['deleted']))).toEqual({
      nodes: 0,
      shelters: 0,
      groups: 0,
      coverageZones: 0,
      assignments: 0,
      total: 0
    })
  })
})
