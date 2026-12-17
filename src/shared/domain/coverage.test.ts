import { describe, expect, it } from 'vitest'
import type { Assignment, CoverageZone, Group, Point2D, Shelter, TimeWindow } from './types'
import { pointInPolygon, pointInRadius, uncoveredGroups, zoneMetrics } from './coverage'

const square: Point2D[] = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
  { x: 0, y: 100 }
]

function makeGroup(
  id: string,
  headcount: number,
  position: Point2D = { x: 50, y: 50 },
  overrides: Partial<Group> = {}
): Group {
  return {
    id,
    label: id,
    headcount,
    location: { mapNodeId: 'm1', position },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides
  }
}

function makeShelter(
  id: string,
  position: Point2D,
  radiusMeters: number,
  overrides: Partial<Shelter> = {}
): Shelter {
  return {
    id,
    typeId: 't1',
    mapNodeId: 'm1',
    position,
    capacitySource: 'people',
    capacityPeople: 100,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters,
    radiusIsOverride: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides
  }
}

function makeAssignment(
  id: string,
  groupId: string,
  shelterId: string,
  count: number,
  timeWindows: TimeWindow[] = [{ startMinute: 0, endMinute: 0 }]
): Assignment {
  return {
    id,
    groupId,
    shelterId,
    count,
    timeWindows,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  }
}

function makeZone(polygon: Point2D[] = square): CoverageZone {
  return {
    id: 'z1',
    mapNodeId: 'm1',
    name: 'zone',
    polygon
  }
}

describe('pointInPolygon', () => {
  it('returns true for a point inside', () => {
    expect(pointInPolygon({ x: 50, y: 50 }, square)).toBe(true)
  })

  it('returns false for points outside', () => {
    expect(pointInPolygon({ x: 150, y: 50 }, square)).toBe(false)
    expect(pointInPolygon({ x: -10, y: 50 }, square)).toBe(false)
    expect(pointInPolygon({ x: 50, y: 150 }, square)).toBe(false)
  })

  it('counts boundary edges as inside', () => {
    expect(pointInPolygon({ x: 0, y: 50 }, square)).toBe(true)
    expect(pointInPolygon({ x: 100, y: 50 }, square)).toBe(true)
    expect(pointInPolygon({ x: 50, y: 0 }, square)).toBe(true)
    expect(pointInPolygon({ x: 50, y: 100 }, square)).toBe(true)
  })

  it('counts vertices as inside', () => {
    for (const vertex of square) {
      expect(pointInPolygon(vertex, square)).toBe(true)
    }
  })

  it('works with reversed orientation and a repeated first vertex', () => {
    const reversed = [...square].reverse()
    expect(pointInPolygon({ x: 50, y: 50 }, reversed)).toBe(true)

    const closed = [...square, { x: 0, y: 0 }]
    expect(pointInPolygon({ x: 50, y: 50 }, closed)).toBe(true)
    expect(pointInPolygon({ x: 0, y: 50 }, closed)).toBe(true)
    expect(pointInPolygon({ x: 150, y: 50 }, closed)).toBe(false)
  })

  it('handles a concave polygon', () => {
    const concave: Point2D[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 40 },
      { x: 40, y: 40 },
      { x: 40, y: 100 },
      { x: 0, y: 100 }
    ]
    expect(pointInPolygon({ x: 60, y: 20 }, concave)).toBe(true)
    expect(pointInPolygon({ x: 20, y: 70 }, concave)).toBe(true)
    expect(pointInPolygon({ x: 60, y: 70 }, concave)).toBe(false)
  })

  it('returns false for fewer than three points', () => {
    expect(pointInPolygon({ x: 0, y: 0 }, [])).toBe(false)
    expect(pointInPolygon({ x: 0, y: 0 }, [{ x: 0, y: 0 }])).toBe(false)
    expect(
      pointInPolygon({ x: 0, y: 0 }, [
        { x: 0, y: 0 },
        { x: 10, y: 0 }
      ])
    ).toBe(false)
  })

  it('returns false for non-finite points or polygon vertices', () => {
    expect(pointInPolygon({ x: Number.NaN, y: 50 }, square)).toBe(false)
    expect(
      pointInPolygon({ x: 50, y: 50 }, [
        { x: 0, y: 0 },
        { x: Number.NaN, y: 0 },
        { x: 10, y: 10 }
      ])
    ).toBe(false)
  })
})

describe('pointInRadius', () => {
  it('returns true inside the radius', () => {
    expect(pointInRadius({ x: 3, y: 3 }, { x: 0, y: 0 }, 5)).toBe(true)
    expect(pointInRadius({ x: 13, y: 14 }, { x: 10, y: 10 }, 5)).toBe(true)
  })

  it('returns false outside the radius', () => {
    expect(pointInRadius({ x: 6, y: 0 }, { x: 0, y: 0 }, 5)).toBe(false)
  })

  it('counts the exact radius boundary as inside', () => {
    expect(pointInRadius({ x: 3, y: 4 }, { x: 0, y: 0 }, 5)).toBe(true)
  })

  it('handles radius zero at the exact center', () => {
    expect(pointInRadius({ x: 10, y: 10 }, { x: 10, y: 10 }, 0)).toBe(true)
    expect(pointInRadius({ x: 10.001, y: 10 }, { x: 10, y: 10 }, 0)).toBe(false)
  })

  it('returns false for invalid radius or points', () => {
    expect(pointInRadius({ x: 0, y: 0 }, { x: 0, y: 0 }, -1)).toBe(false)
    expect(pointInRadius({ x: 0, y: 0 }, { x: 0, y: 0 }, Number.NaN)).toBe(false)
    expect(pointInRadius({ x: Number.NaN, y: 0 }, { x: 0, y: 0 }, 5)).toBe(false)
    expect(pointInRadius({ x: 0, y: 0 }, { x: Number.NaN, y: 0 }, 5)).toBe(false)
  })
})

describe('zoneMetrics', () => {
  it('computes demand, covered people, and coverage percent', () => {
    const zone = makeZone()
    const groups = [
      makeGroup('g1', 100, { x: 50, y: 50 }),
      makeGroup('g2', 50, { x: 150, y: 150 }),
      makeGroup('g3', 25, { x: 0, y: 50 })
    ]
    const shelters = [
      makeShelter('s1', { x: 100, y: 50 }, 60),
      makeShelter('s2', { x: 0, y: 60 }, 10)
    ]
    const assignments = [
      makeAssignment('a1', 'g1', 's1', 60),
      makeAssignment('a2', 'g1', 's2', 10),
      makeAssignment('a3', 'g2', 's1', 50),
      makeAssignment('a4', 'g3', 's2', 20),
      makeAssignment('a5', 'g1', 'missing-shelter', 5)
    ]

    expect(zoneMetrics(zone, groups, shelters, assignments)).toEqual({
      zoneId: 'z1',
      demandPeople: 125,
      coveredPeople: 80,
      coveragePercent: 64
    })
  })

  it('returns zero coverage percent when demand is zero', () => {
    const zone = makeZone()
    expect(zoneMetrics(zone, [], [], [])).toEqual({
      zoneId: 'z1',
      demandPeople: 0,
      coveredPeople: 0,
      coveragePercent: 0
    })

    const outsideGroups = [makeGroup('g1', 100, { x: 500, y: 500 })]
    expect(zoneMetrics(zone, outsideGroups, [], [])).toEqual({
      zoneId: 'z1',
      demandPeople: 0,
      coveredPeople: 0,
      coveragePercent: 0
    })
  })

  it('does not cap coveredPeople at demandPeople', () => {
    const zone = makeZone()
    const groups = [makeGroup('g1', 10, { x: 50, y: 50 })]
    const shelters = [makeShelter('s1', { x: 50, y: 50 }, 10)]
    const assignments = [makeAssignment('a1', 'g1', 's1', 25)]

    expect(zoneMetrics(zone, groups, shelters, assignments)).toEqual({
      zoneId: 'z1',
      demandPeople: 10,
      coveredPeople: 25,
      coveragePercent: 250
    })
  })

  it('counts boundary points inside the polygon and radius', () => {
    const zone = makeZone()
    const groups = [makeGroup('g1', 40, { x: 0, y: 50 })]
    const shelters = [makeShelter('s1', { x: 0, y: 45 }, 5)]
    const assignments = [makeAssignment('a1', 'g1', 's1', 40)]

    const metrics = zoneMetrics(zone, groups, shelters, assignments)
    expect(metrics.coveragePercent).toBeCloseTo(100)
  })

  it('ignores time windows when computing coverage', () => {
    const zone = makeZone()
    const groups = [makeGroup('g1', 10, { x: 50, y: 50 })]
    const shelters = [makeShelter('s1', { x: 50, y: 50 }, 1)]
    const assignments = [makeAssignment('a1', 'g1', 's1', 10, [])]

    expect(zoneMetrics(zone, groups, shelters, assignments).coveredPeople).toBe(10)
  })

  it('ignores zero, negative, and NaN counts', () => {
    const zone = makeZone()
    const groups = [
      makeGroup('g1', 10, { x: 50, y: 50 }),
      makeGroup('g2', Number.NaN, { x: 50, y: 50 }),
      makeGroup('g3', -5, { x: 50, y: 50 })
    ]
    const shelters = [makeShelter('s1', { x: 50, y: 50 }, 1)]
    const assignments = [
      makeAssignment('a1', 'g1', 's1', 4),
      makeAssignment('a2', 'g1', 's1', Number.NaN),
      makeAssignment('a3', 'g1', 's1', -3)
    ]

    expect(zoneMetrics(zone, groups, shelters, assignments)).toEqual({
      zoneId: 'z1',
      demandPeople: 10,
      coveredPeople: 4,
      coveragePercent: 40
    })
  })

  it('handles empty groups, shelters, and assignments', () => {
    expect(zoneMetrics(makeZone(), [], [], [])).toEqual({
      zoneId: 'z1',
      demandPeople: 0,
      coveredPeople: 0,
      coveragePercent: 0
    })
  })
})

describe('uncoveredGroups', () => {
  it('omits fully covered groups', () => {
    const groups = [makeGroup('g1', 100, { x: 10, y: 10 })]
    const shelters = [makeShelter('s1', { x: 10, y: 10 }, 5)]
    const assignments = [makeAssignment('a1', 'g1', 's1', 100)]

    expect(uncoveredGroups(groups, shelters, assignments)).toEqual([])
  })

  it('reports a group with no assignments', () => {
    const groups = [makeGroup('g1', 100, { x: 10, y: 10 })]
    expect(uncoveredGroups(groups, [], [])).toEqual([
      {
        groupId: 'g1',
        headcount: 100,
        assignedCovered: 0,
        unassigned: 100,
        uncoveredHeadcount: 100
      }
    ])
  })

  it('reports partial covering assignment', () => {
    const groups = [makeGroup('g1', 100, { x: 10, y: 10 })]
    const shelters = [makeShelter('s1', { x: 10, y: 10 }, 5)]
    const assignments = [makeAssignment('a1', 'g1', 's1', 60)]

    expect(uncoveredGroups(groups, shelters, assignments)).toEqual([
      {
        groupId: 'g1',
        headcount: 100,
        assignedCovered: 60,
        unassigned: 40,
        uncoveredHeadcount: 40
      }
    ])
  })

  it('distinguishes unassigned from assigned-but-not-covered', () => {
    const groups = [makeGroup('g1', 100, { x: 10, y: 10 })]
    const shelters = [
      makeShelter('s1', { x: 10, y: 10 }, 5),
      makeShelter('s2', { x: 100, y: 100 }, 5)
    ]
    const assignments = [makeAssignment('a1', 'g1', 's1', 60), makeAssignment('a2', 'g1', 's2', 40)]

    expect(uncoveredGroups(groups, shelters, assignments)).toEqual([
      {
        groupId: 'g1',
        headcount: 100,
        assignedCovered: 60,
        unassigned: 0,
        uncoveredHeadcount: 40
      }
    ])
  })

  it('reports assigned-to-non-covering-shelter as uncovered', () => {
    const groups = [makeGroup('g1', 100, { x: 10, y: 10 })]
    const shelters = [makeShelter('s1', { x: 100, y: 100 }, 5)]
    const assignments = [makeAssignment('a1', 'g1', 's1', 100)]

    expect(uncoveredGroups(groups, shelters, assignments)).toEqual([
      {
        groupId: 'g1',
        headcount: 100,
        assignedCovered: 0,
        unassigned: 0,
        uncoveredHeadcount: 100
      }
    ])
  })

  it('caps covered headcount and clamps unassigned when over-assigned', () => {
    const groups = [makeGroup('g1', 100, { x: 10, y: 10 })]
    const covering = [makeShelter('s1', { x: 10, y: 10 }, 5)]
    expect(uncoveredGroups(groups, covering, [makeAssignment('a1', 'g1', 's1', 150)])).toEqual([])

    const nonCovering = [makeShelter('s1', { x: 100, y: 100 }, 5)]
    expect(uncoveredGroups(groups, nonCovering, [makeAssignment('a1', 'g1', 's1', 150)])).toEqual([
      {
        groupId: 'g1',
        headcount: 100,
        assignedCovered: 0,
        unassigned: 0,
        uncoveredHeadcount: 100
      }
    ])
  })

  it('counts the radius boundary as covering', () => {
    const groups = [makeGroup('g1', 50, { x: 3, y: 4 })]
    const shelters = [makeShelter('s1', { x: 0, y: 0 }, 5)]
    const assignments = [makeAssignment('a1', 'g1', 's1', 50)]

    expect(uncoveredGroups(groups, shelters, assignments)).toEqual([])
  })

  it('counts a missing shelter assignment as assigned but not covered', () => {
    const groups = [makeGroup('g1', 100, { x: 10, y: 10 })]
    const assignments = [makeAssignment('a1', 'g1', 'missing-shelter', 100)]

    expect(uncoveredGroups(groups, [], assignments)).toEqual([
      {
        groupId: 'g1',
        headcount: 100,
        assignedCovered: 0,
        unassigned: 0,
        uncoveredHeadcount: 100
      }
    ])
  })

  it('preserves group order and includes only uncovered groups', () => {
    const groups = [
      makeGroup('g1', 100, { x: 10, y: 10 }),
      makeGroup('g2', 100, { x: 50, y: 50 }),
      makeGroup('g3', 100, { x: 10, y: 10 })
    ]
    const shelters = [makeShelter('s1', { x: 50, y: 50 }, 5)]
    const assignments = [
      makeAssignment('a2', 'g2', 's1', 100),
      makeAssignment('a1', 'g1', 's1', 40)
    ]

    expect(uncoveredGroups(groups, shelters, assignments)).toEqual([
      {
        groupId: 'g1',
        headcount: 100,
        assignedCovered: 0,
        unassigned: 60,
        uncoveredHeadcount: 100
      },
      {
        groupId: 'g3',
        headcount: 100,
        assignedCovered: 0,
        unassigned: 100,
        uncoveredHeadcount: 100
      }
    ])
  })

  it('ignores zero/NaN values and returns empty for no groups', () => {
    const groups = [
      makeGroup('g0', 0, { x: 10, y: 10 }),
      makeGroup('g1', Number.NaN, { x: 10, y: 10 })
    ]
    expect(uncoveredGroups(groups, [], [])).toEqual([])
    expect(uncoveredGroups([], [], [])).toEqual([])

    const group = [makeGroup('g1', 50, { x: 10, y: 10 })]
    const shelters = [makeShelter('s1', { x: 10, y: 10 }, 5)]
    const assignments = [
      makeAssignment('a1', 'g1', 's1', 0),
      makeAssignment('a2', 'g1', 's1', Number.NaN),
      makeAssignment('a3', 'g1', 's1', -4)
    ]
    expect(uncoveredGroups(group, shelters, assignments)).toEqual([
      {
        groupId: 'g1',
        headcount: 50,
        assignedCovered: 0,
        unassigned: 50,
        uncoveredHeadcount: 50
      }
    ])
  })
})
