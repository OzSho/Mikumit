import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type { Assignment, CoverageZone, Group, MapNode, Shelter } from '../domain/types'
import { zoneMetricsForNode } from './zoneAnalysis'

const now = '2026-01-01T00:00:00.000Z'

const zone: CoverageZone = {
  id: 'z1',
  mapNodeId: 'node-1',
  name: 'אזור',
  polygon: [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
    { x: 0, y: 100 }
  ]
}

function group(id: string, mapNodeId: string, x: number): Group {
  return {
    id,
    label: id,
    headcount: 10,
    location: { mapNodeId, position: { x, y: 10 } },
    createdAt: now,
    updatedAt: now
  }
}

function shelter(id: string, mapNodeId: string, x: number): Shelter {
  return {
    id,
    typeId: 'rehavam',
    mapNodeId,
    position: { x, y: 10 },
    capacitySource: 'people',
    capacityPeople: 100,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 100,
    radiusIsOverride: false,
    createdAt: now,
    updatedAt: now
  }
}

function assignment(groupId: string, shelterId: string, count: number): Assignment {
  return {
    id: `${groupId}-${shelterId}`,
    groupId,
    shelterId,
    count,
    timeWindows: [{ startMinute: 0, endMinute: 0 }],
    createdAt: now,
    updatedAt: now
  }
}

describe('zoneMetricsForNode', () => {
  it('passes only groups and shelters from the zone map node to M2', () => {
    const project = createEmptyProject()
    project.coverageZones = [zone]
    project.groups = [group('g1', 'node-1', 10), group('g2', 'node-2', 20)]
    project.shelters = [
      shelter('s1', 'node-1', 10),
      shelter('s2', 'node-2', 10)
    ]
    project.assignments = [
      assignment('g1', 's1', 10),
      assignment('g1', 's2', 10),
      assignment('g2', 's2', 10)
    ]

    expect(zoneMetricsForNode(zone, project)).toEqual({
      zoneId: 'z1',
      demandPeople: 10,
      coveredPeople: 10,
      coveragePercent: 100
    })
  })

  it('aggregates descendant groups and shelters transformed into the zone node frame', () => {
    const project = createEmptyProject()
    const makeNode = (
      id: string,
      parentId: string | null,
      depth: number,
      anchor?: { x: number; y: number }
    ): MapNode => ({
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
      calibration: { pixelsPerMeter: 10 },
      ...(anchor !== undefined ? { anchorOnParent: anchor } : {})
    })
    project.mapNodes = [
      makeNode('node-1', null, 0),
      makeNode('child', 'node-1', 1, { x: 5, y: 5 }),
      makeNode('other-root', null, 0)
    ]
    project.coverageZones = [zone]
    // Child group at (5,5) local lands at (10, 10) in node-1, inside zone.
    project.groups = [
      group('g1', 'node-1', 10),
      group('g-child', 'child', 5),
      group('g-outside', 'other-root', 10)
    ]
    project.shelters = [shelter('s1', 'node-1', 10)]
    project.assignments = [assignment('g1', 's1', 10), assignment('g-child', 's1', 5)]

    expect(zoneMetricsForNode(zone, project)).toEqual({
      zoneId: 'z1',
      demandPeople: 20,
      coveredPeople: 15,
      coveragePercent: 75
    })
  })

  it('skips descendant entities whose chain is uncalibrated', () => {
    const project = createEmptyProject()
    const makeNode = (
      id: string,
      parentId: string | null,
      depth: number,
      pixelsPerMeter: number
    ): MapNode => ({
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
      ...(parentId !== null ? { anchorOnParent: { x: 0, y: 0 } } : {})
    })
    project.mapNodes = [makeNode('node-1', null, 0, 10), makeNode('child', 'node-1', 1, 0)]
    project.coverageZones = [zone]
    project.groups = [group('g1', 'node-1', 10), group('g-child', 'child', 10)]
    project.shelters = [shelter('s1', 'node-1', 10)]
    project.assignments = [assignment('g1', 's1', 10), assignment('g-child', 's1', 5)]

    expect(zoneMetricsForNode(zone, project)).toEqual({
      zoneId: 'z1',
      demandPeople: 10,
      coveredPeople: 10,
      coveragePercent: 100
    })
  })
})
