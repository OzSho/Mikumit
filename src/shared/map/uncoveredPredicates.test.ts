import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type { Assignment, CoverageZone, Group, Shelter } from '../domain/types'
import {
  collectUncoveredGroups,
  filterUncoveredGroupsInZone,
  hasTemporalUndercoverage
} from './uncoveredPredicates'

const now = '2026-01-01T00:00:00.000Z'

function group(id: string, mapNodeId: string, x = 0, headcount = 10): Group {
  return {
    id,
    label: id,
    headcount,
    location: { mapNodeId, position: { x, y: 0 } },
    createdAt: now,
    updatedAt: now
  }
}

function shelter(id: string, mapNodeId: string, x = 0, radius = 100): Shelter {
  return {
    id,
    typeId: 'rehavam',
    mapNodeId,
    position: { x, y: 0 },
    capacitySource: 'people',
    capacityPeople: 100,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: radius,
    radiusIsOverride: false,
    createdAt: now,
    updatedAt: now
  }
}

function assignment(
  id: string,
  groupId: string,
  shelterId: string,
  count: number,
  windows: Array<{ startMinute: number; endMinute: number }>
): Assignment {
  return {
    id,
    groupId,
    shelterId,
    count,
    timeWindows: windows,
    createdAt: now,
    updatedAt: now
  }
}

describe('hasTemporalUndercoverage', () => {
  it('flags a group whose assignment covers only part of the day', () => {
    const g = group('g1', 'node-1', 0, 100)
    const assignments = [
      assignment('a1', 'g1', 's1', 100, [{ startMinute: 480, endMinute: 840 }])
    ]
    expect(hasTemporalUndercoverage(g, assignments)).toBe(true)
  })

  it('does not flag a full-day full-headcount assignment', () => {
    const g = group('g1', 'node-1', 0, 100)
    const assignments = [
      assignment('a1', 'g1', 's1', 100, [{ startMinute: 0, endMinute: 0 }])
    ]
    expect(hasTemporalUndercoverage(g, assignments)).toBe(false)
  })
})

describe('collectUncoveredGroups', () => {
  it('includes spatial M2-uncovered groups and temporal-only groups', () => {
    const project = createEmptyProject()
    project.groups = [
      group('g-spatial', 'node-1', 500, 10),
      group('g-temporal', 'node-1', 10, 10),
      group('g-covered', 'node-1', 20, 10)
    ]
    project.shelters = [shelter('s1', 'node-1', 10, 50)]
    project.assignments = [
      assignment('a-temporal', 'g-temporal', 's1', 10, [
        { startMinute: 480, endMinute: 840 }
      ]),
      assignment('a-covered', 'g-covered', 's1', 10, [{ startMinute: 0, endMinute: 0 }])
    ]

    const rows = collectUncoveredGroups(project)
    const ids = rows.map((row) => row.group.id).sort()
    expect(ids).toEqual(['g-spatial', 'g-temporal'])

    const temporalRow = rows.find((row) => row.group.id === 'g-temporal')
    expect(temporalRow?.spatialUncovered).toBe(false)
    expect(temporalRow?.temporalUncovered).toBe(true)
    expect(temporalRow?.covered).toBe(10)
  })

  it('does not let a shelter on another node cover a group', () => {
    const project = createEmptyProject()
    project.groups = [group('g1', 'node-1', 0, 10)]
    project.shelters = [shelter('s2', 'node-2', 0, 100)]
    project.assignments = [
      assignment('a1', 'g1', 's2', 10, [{ startMinute: 0, endMinute: 0 }])
    ]

    const rows = collectUncoveredGroups(project)
    expect(rows.map((row) => row.group.id)).toEqual(['g1'])
    expect(rows[0].spatialUncovered).toBe(true)
    expect(rows[0].uncovered).toBe(10)
  })
})

describe('filterUncoveredGroupsInZone', () => {
  it('keeps only groups on the zone node whose location point is inside the polygon', () => {
    const project = createEmptyProject()
    project.groups = [
      group('inside', 'node-1', 50, 10),
      group('outside', 'node-1', 500, 10),
      group('other-node', 'node-2', 50, 10)
    ]
    const zone: CoverageZone = {
      id: 'z1',
      mapNodeId: 'node-1',
      name: 'אזור',
      polygon: [
        { x: 0, y: -10 },
        { x: 100, y: -10 },
        { x: 100, y: 10 },
        { x: 0, y: 10 }
      ]
    }

    const rows = collectUncoveredGroups(project)
    expect(filterUncoveredGroupsInZone(rows, zone).map((row) => row.group.id)).toEqual([
      'inside'
    ])
  })
})
