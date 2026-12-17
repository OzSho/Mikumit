import { describe, expect, it } from 'vitest'
import type { Assignment, Shelter, ShelterType, TimeWindow } from './types'
import {
  activeCountAtMinute,
  bucketProfile,
  freeSlots,
  normalizeWindow,
  peakConcurrency,
  shelterUtilization,
  windowsOverlap
} from './time'

function makeAssignment(
  id: string,
  count: number,
  timeWindows: TimeWindow[],
  overrides: Partial<Assignment> = {}
): Assignment {
  return {
    id,
    groupId: 'g1',
    shelterId: 's1',
    count,
    timeWindows,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides
  }
}

function makeShelter(overrides: Partial<Shelter> = {}): Shelter {
  return {
    id: 's1',
    typeId: 't1',
    mapNodeId: 'm1',
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople: 10,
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

describe('normalizeWindow', () => {
  it('keeps a normal same-day window', () => {
    expect(normalizeWindow({ startMinute: 480, endMinute: 840, days: [1, 3] })).toEqual([
      { startMinute: 480, endMinute: 840, days: [1, 3] }
    ])
  })

  it('treats endMinute === startMinute as a full 24h day', () => {
    expect(normalizeWindow({ startMinute: 600, endMinute: 600, days: [2] })).toEqual([
      { startMinute: 0, endMinute: 1440, days: [2] }
    ])
  })

  it('treats 00:00-00:00 as a full day without days', () => {
    expect(normalizeWindow({ startMinute: 0, endMinute: 0 })).toEqual([
      { startMinute: 0, endMinute: 1440 }
    ])
  })

  it('splits a wrap-around window into late and early segments', () => {
    expect(normalizeWindow({ startMinute: 1320, endMinute: 120, days: [0] })).toEqual([
      { startMinute: 1320, endMinute: 1440, days: [0] },
      { startMinute: 0, endMinute: 120, days: [0] }
    ])
  })

  it('omits the empty early segment when a wrap ends at 00:00', () => {
    expect(normalizeWindow({ startMinute: 1320, endMinute: 0 })).toEqual([
      { startMinute: 1320, endMinute: 1440 }
    ])
  })

  it('returns no windows for invalid minutes', () => {
    expect(normalizeWindow({ startMinute: Number.NaN, endMinute: 60 })).toEqual([])
    expect(normalizeWindow({ startMinute: 60, endMinute: Number.NaN })).toEqual([])
    expect(normalizeWindow({ startMinute: -1, endMinute: 60 })).toEqual([])
    expect(normalizeWindow({ startMinute: 0, endMinute: 1440 })).toEqual([])
    expect(normalizeWindow({ startMinute: 1.5, endMinute: 60 })).toEqual([])
  })

  it('returns no windows when days is an empty list', () => {
    expect(normalizeWindow({ startMinute: 60, endMinute: 120, days: [] })).toEqual([])
  })

  it('deduplicates and filters invalid day values', () => {
    expect(normalizeWindow({ startMinute: 60, endMinute: 120, days: [1, 9, 1, 3] })).toEqual([
      { startMinute: 60, endMinute: 120, days: [1, 3] }
    ])
  })
})

describe('windowsOverlap', () => {
  it('returns true for overlapping intervals', () => {
    expect(
      windowsOverlap({ startMinute: 480, endMinute: 840 }, { startMinute: 600, endMinute: 720 })
    ).toBe(true)
  })

  it('returns false for intervals that only touch at an endpoint', () => {
    expect(
      windowsOverlap({ startMinute: 480, endMinute: 840 }, { startMinute: 840, endMinute: 900 })
    ).toBe(false)
  })

  it('returns false for disjoint intervals', () => {
    expect(
      windowsOverlap({ startMinute: 0, endMinute: 60 }, { startMinute: 120, endMinute: 180 })
    ).toBe(false)
  })

  it('handles wrap-around overlap on both sides of midnight', () => {
    const wrap: TimeWindow = { startMinute: 1320, endMinute: 120 }
    expect(windowsOverlap(wrap, { startMinute: 60, endMinute: 90 })).toBe(true)
    expect(windowsOverlap(wrap, { startMinute: 1380, endMinute: 1400 })).toBe(true)
    expect(windowsOverlap(wrap, { startMinute: 600, endMinute: 700 })).toBe(false)
  })

  it('treats a full-day window as overlapping any valid window', () => {
    expect(
      windowsOverlap({ startMinute: 300, endMinute: 300 }, { startMinute: 0, endMinute: 1 })
    ).toBe(true)
  })

  it('respects days[] filtering', () => {
    expect(
      windowsOverlap(
        { startMinute: 480, endMinute: 600, days: [0] },
        { startMinute: 540, endMinute: 660, days: [1] }
      )
    ).toBe(false)
    expect(
      windowsOverlap(
        { startMinute: 480, endMinute: 600, days: [0, 1] },
        { startMinute: 540, endMinute: 660, days: [1, 2] }
      )
    ).toBe(true)
  })

  it('treats omitted days as every day and empty days as no day', () => {
    expect(
      windowsOverlap(
        { startMinute: 480, endMinute: 600 },
        { startMinute: 540, endMinute: 660, days: [6] }
      )
    ).toBe(true)
    expect(
      windowsOverlap(
        { startMinute: 480, endMinute: 600, days: [] },
        { startMinute: 540, endMinute: 660 }
      )
    ).toBe(false)
  })

  it('returns false when either window is invalid', () => {
    expect(
      windowsOverlap(
        { startMinute: Number.NaN, endMinute: 600 },
        { startMinute: 540, endMinute: 660 }
      )
    ).toBe(false)
  })
})

describe('activeCountAtMinute', () => {
  it('includes the start minute and excludes the end minute', () => {
    const assignments = [makeAssignment('a1', 5, [{ startMinute: 480, endMinute: 600 }])]
    expect(activeCountAtMinute(assignments, 480, 0)).toBe(5)
    expect(activeCountAtMinute(assignments, 599, 0)).toBe(5)
    expect(activeCountAtMinute(assignments, 600, 0)).toBe(0)
  })

  it('respects days[] filtering', () => {
    const assignments = [makeAssignment('a1', 5, [{ startMinute: 480, endMinute: 600, days: [0] }])]
    expect(activeCountAtMinute(assignments, 500, 0)).toBe(5)
    expect(activeCountAtMinute(assignments, 500, 1)).toBe(0)
  })

  it('treats omitted days as every day', () => {
    const assignments = [makeAssignment('a1', 5, [{ startMinute: 480, endMinute: 600 }])]
    expect(activeCountAtMinute(assignments, 500, 6)).toBe(5)
  })

  it('handles wrap-around windows', () => {
    const assignments = [
      makeAssignment('a1', 5, [{ startMinute: 1320, endMinute: 120, days: [0] }])
    ]
    expect(activeCountAtMinute(assignments, 1380, 0)).toBe(5)
    expect(activeCountAtMinute(assignments, 30, 0)).toBe(5)
    expect(activeCountAtMinute(assignments, 30, 1)).toBe(0)
  })

  it('sums active assignments', () => {
    const assignments = [
      makeAssignment('a1', 3, [{ startMinute: 480, endMinute: 600 }]),
      makeAssignment('a2', 4, [{ startMinute: 540, endMinute: 660 }])
    ]
    expect(activeCountAtMinute(assignments, 500, 0)).toBe(3)
    expect(activeCountAtMinute(assignments, 550, 0)).toBe(7)
  })

  it('counts an assignment once when its windows overlap', () => {
    const assignments = [
      makeAssignment('a1', 4, [
        { startMinute: 0, endMinute: 120 },
        { startMinute: 60, endMinute: 180 }
      ])
    ]
    expect(activeCountAtMinute(assignments, 90, 0)).toBe(4)
  })

  it('returns 0 for empty assignments and invalid minute/day', () => {
    expect(activeCountAtMinute([], 500, 0)).toBe(0)
    const assignments = [makeAssignment('a1', 5, [{ startMinute: 480, endMinute: 600 }])]
    expect(activeCountAtMinute(assignments, 1440, 0)).toBe(0)
    expect(activeCountAtMinute(assignments, 500, -1)).toBe(0)
    expect(activeCountAtMinute(assignments, 500, 7)).toBe(0)
    expect(activeCountAtMinute(assignments, Number.NaN, 0)).toBe(0)
  })

  it('ignores zero, negative, and NaN counts', () => {
    const assignments = [
      makeAssignment('a1', 0, [{ startMinute: 0, endMinute: 0 }]),
      makeAssignment('a2', -3, [{ startMinute: 0, endMinute: 0 }]),
      makeAssignment('a3', Number.NaN, [{ startMinute: 0, endMinute: 0 }])
    ]
    expect(activeCountAtMinute(assignments, 0, 0)).toBe(0)
  })
})

describe('peakConcurrency', () => {
  it('returns zero for empty assignments', () => {
    expect(peakConcurrency([])).toEqual({ peakPeople: 0, peakAtMinute: 0 })
  })

  it('finds a basic peak and its minute', () => {
    const assignments = [makeAssignment('a1', 5, [{ startMinute: 480, endMinute: 600 }])]
    expect(peakConcurrency(assignments)).toEqual({ peakPeople: 5, peakAtMinute: 480 })
  })

  it('does not add adjacent intervals at their shared endpoint', () => {
    const assignments = [
      makeAssignment('a1', 5, [{ startMinute: 0, endMinute: 60 }]),
      makeAssignment('a2', 5, [{ startMinute: 60, endMinute: 120 }])
    ]
    expect(peakConcurrency(assignments)).toEqual({ peakPeople: 5, peakAtMinute: 0 })
  })

  it('uses exact interval endpoints for an overlapping sweep', () => {
    const assignments = [
      makeAssignment('a1', 3, [{ startMinute: 0, endMinute: 100 }]),
      makeAssignment('a2', 4, [{ startMinute: 50, endMinute: 150 }]),
      makeAssignment('a3', 2, [{ startMinute: 90, endMinute: 110 }])
    ]
    expect(peakConcurrency(assignments)).toEqual({ peakPeople: 9, peakAtMinute: 90 })
  })

  it('takes the peak across filtered days', () => {
    const assignments = [
      makeAssignment('a1', 5, [{ startMinute: 470, endMinute: 480, days: [0] }]),
      makeAssignment('a2', 8, [{ startMinute: 470, endMinute: 480, days: [1] }])
    ]
    expect(peakConcurrency(assignments)).toEqual({ peakPeople: 8, peakAtMinute: 470 })
  })

  it('breaks cross-day ties by earliest minute-of-day', () => {
    const assignments = [
      makeAssignment('a1', 5, [{ startMinute: 600, endMinute: 700, days: [0] }]),
      makeAssignment('a2', 5, [{ startMinute: 300, endMinute: 400, days: [1] }])
    ]
    expect(peakConcurrency(assignments)).toEqual({ peakPeople: 5, peakAtMinute: 300 })
  })

  it('handles wrap-around and full-day windows', () => {
    const wrap = [makeAssignment('a1', 4, [{ startMinute: 1320, endMinute: 120 }])]
    expect(peakConcurrency(wrap)).toEqual({ peakPeople: 4, peakAtMinute: 0 })

    const fullDay = [makeAssignment('a1', 7, [{ startMinute: 300, endMinute: 300 }])]
    expect(peakConcurrency(fullDay)).toEqual({ peakPeople: 7, peakAtMinute: 0 })
  })

  it('counts overlapping windows of the same assignment once', () => {
    const assignments = [
      makeAssignment('a1', 4, [
        { startMinute: 0, endMinute: 100 },
        { startMinute: 50, endMinute: 150 }
      ])
    ]
    expect(peakConcurrency(assignments)).toEqual({ peakPeople: 4, peakAtMinute: 0 })
  })

  it('ignores zero/NaN counts and invalid windows', () => {
    const assignments = [
      makeAssignment('a1', 0, [{ startMinute: 0, endMinute: 0 }]),
      makeAssignment('a2', Number.NaN, [{ startMinute: 0, endMinute: 0 }]),
      makeAssignment('a3', 4, [{ startMinute: Number.NaN, endMinute: 60 }])
    ]
    expect(peakConcurrency(assignments)).toEqual({ peakPeople: 0, peakAtMinute: 0 })
  })
})

describe('bucketProfile', () => {
  it('returns the expected bucket counts for 15/30/60-minute buckets', () => {
    expect(bucketProfile([], 15)).toHaveLength(96)
    expect(bucketProfile([], 30)).toHaveLength(48)
    expect(bucketProfile([], 60)).toHaveLength(24)
    expect(bucketProfile([], 15).every((count) => count === 0)).toBe(true)
  })

  it('uses MAX active count in a bucket, not the average', () => {
    const assignments = [
      makeAssignment('a1', 10, [{ startMinute: 0, endMinute: 1 }]),
      makeAssignment('a2', 2, [{ startMinute: 1, endMinute: 15 }])
    ]
    const profile = bucketProfile(assignments, 15)
    expect(profile[0]).toBe(10)
    expect(profile[1]).toBe(0)
  })

  it('respects half-open bucket boundaries', () => {
    const assignments = [
      makeAssignment('a1', 5, [{ startMinute: 0, endMinute: 15 }]),
      makeAssignment('a2', 7, [{ startMinute: 14, endMinute: 16 }])
    ]
    const profile = bucketProfile(assignments, 15)
    expect(profile[0]).toBe(12)
    expect(profile[1]).toBe(7)
    expect(profile[2]).toBe(0)
  })

  it('takes the maximum across all days for each bucket', () => {
    const assignments = [
      makeAssignment('a1', 3, [{ startMinute: 0, endMinute: 30, days: [0] }]),
      makeAssignment('a2', 8, [{ startMinute: 0, endMinute: 30, days: [1] }])
    ]
    const profile = bucketProfile(assignments, 15)
    expect(profile[0]).toBe(8)
    expect(profile[1]).toBe(8)
  })

  it('handles full-day and wrap-around windows', () => {
    const fullDay = bucketProfile([makeAssignment('a1', 6, [{ startMinute: 0, endMinute: 0 }])], 60)
    expect(fullDay).toHaveLength(24)
    expect(fullDay.every((count) => count === 6)).toBe(true)

    const wrap = bucketProfile(
      [makeAssignment('a1', 4, [{ startMinute: 1320, endMinute: 120 }])],
      15
    )
    expect(wrap.slice(0, 8).every((count) => count === 4)).toBe(true)
    expect(wrap.slice(8, 88).every((count) => count === 0)).toBe(true)
    expect(wrap.slice(88).every((count) => count === 4)).toBe(true)
  })

  it('ignores zero/NaN counts and invalid windows', () => {
    const profile = bucketProfile(
      [
        makeAssignment('a1', 0, [{ startMinute: 0, endMinute: 0 }]),
        makeAssignment('a2', Number.NaN, [{ startMinute: 0, endMinute: 0 }]),
        makeAssignment('a3', 5, [{ startMinute: -1, endMinute: 60 }])
      ],
      15
    )
    expect(profile.every((count) => count === 0)).toBe(true)
  })
})

describe('freeSlots', () => {
  it('returns the full day when there are no assignments', () => {
    expect(freeSlots([], 10, 1)).toEqual([{ startMinute: 0, endMinute: 1440, days: [1] }])
  })

  it('returns the full day when active count stays below capacity', () => {
    const assignments = [makeAssignment('a1', 5, [{ startMinute: 0, endMinute: 0 }])]
    expect(freeSlots(assignments, 10, 2)).toEqual([{ startMinute: 0, endMinute: 1440, days: [2] }])
  })

  it('returns no free slots at exact capacity all day', () => {
    const assignments = [makeAssignment('a1', 10, [{ startMinute: 0, endMinute: 0 }])]
    expect(freeSlots(assignments, 10, 0)).toEqual([])
  })

  it('returns no free slots when over capacity', () => {
    const assignments = [makeAssignment('a1', 12, [{ startMinute: 0, endMinute: 0 }])]
    expect(freeSlots(assignments, 10, 0)).toEqual([])
  })

  it('returns the complement intervals with gaps merged', () => {
    const assignments = [
      makeAssignment('a1', 10, [
        { startMinute: 0, endMinute: 480 },
        { startMinute: 960, endMinute: 0 }
      ]),
      makeAssignment('a2', 6, [{ startMinute: 480, endMinute: 960 }])
    ]
    expect(freeSlots(assignments, 10, 2)).toEqual([{ startMinute: 480, endMinute: 960, days: [2] }])
  })

  it('merges adjacent free segments across count changes', () => {
    const assignments = [
      makeAssignment('a1', 3, [{ startMinute: 0, endMinute: 60 }]),
      makeAssignment('a2', 5, [{ startMinute: 60, endMinute: 120 }])
    ]
    expect(freeSlots(assignments, 10, 0)).toEqual([{ startMinute: 0, endMinute: 1440, days: [0] }])
  })

  it('leaves a gap for a wrap-around assignment', () => {
    const assignments = [makeAssignment('a1', 5, [{ startMinute: 1320, endMinute: 120 }])]
    expect(freeSlots(assignments, 5, 0)).toEqual([{ startMinute: 120, endMinute: 1320, days: [0] }])
  })

  it('returns none for invalid day/capacity or zero capacity', () => {
    const assignments = [makeAssignment('a1', 1, [{ startMinute: 0, endMinute: 0 }])]
    expect(freeSlots(assignments, 0, 0)).toEqual([])
    expect(freeSlots(assignments, -1, 0)).toEqual([])
    expect(freeSlots(assignments, Number.NaN, 0)).toEqual([])
    expect(freeSlots(assignments, 10, 7)).toEqual([])
    expect(freeSlots(assignments, 10, Number.NaN)).toEqual([])
  })
})

describe('shelterUtilization', () => {
  it('filters other shelters and computes peak and overcapacity', () => {
    const shelter = makeShelter()
    const assignments = [
      makeAssignment('a1', 6, [{ startMinute: 480, endMinute: 600 }]),
      makeAssignment('a2', 5, [{ startMinute: 540, endMinute: 660 }]),
      makeAssignment('other', 100, [{ startMinute: 0, endMinute: 0 }], {
        shelterId: 's2'
      })
    ]
    const result = shelterUtilization(shelter, assignments, makeType())
    expect(result.shelterId).toBe('s1')
    expect(result.capacityPeople).toBe(10)
    expect(result.assignedPeakPeople).toBe(11)
    expect(result.utilizationPercent).toBeCloseTo(110)
    expect(result.isOverCapacity).toBe(true)
    expect(result.fullAtAllTimes).toBe(false)
    expect(result.hasFreeCapacityAtAllTimes).toBe(false)
  })

  it('handles the exact-capacity edge', () => {
    const shelter = makeShelter()
    const assignments = [makeAssignment('a1', 10, [{ startMinute: 0, endMinute: 0 }])]
    const result = shelterUtilization(shelter, assignments, makeType())
    expect(result.assignedPeakPeople).toBe(10)
    expect(result.utilizationPercent).toBe(100)
    expect(result.isOverCapacity).toBe(false)
    expect(result.fullAtAllTimes).toBe(true)
    expect(result.hasFreeCapacityAtAllTimes).toBe(false)
    expect(result.freeSlots).toEqual([])
  })

  it('reports free capacity all day when below capacity', () => {
    const shelter = makeShelter()
    const assignments = [makeAssignment('a1', 5, [{ startMinute: 0, endMinute: 0 }])]
    const result = shelterUtilization(shelter, assignments, makeType())
    expect(result.utilizationPercent).toBe(50)
    expect(result.fullAtAllTimes).toBe(false)
    expect(result.hasFreeCapacityAtAllTimes).toBe(true)
    expect(result.freeSlots).toHaveLength(7)
    expect(result.freeSlots[0]).toEqual({
      startMinute: 0,
      endMinute: 1440,
      days: [0]
    })
    expect(result.freeSlots[6]).toEqual({
      startMinute: 0,
      endMinute: 1440,
      days: [6]
    })
  })

  it('handles capacity 0 without dividing by zero', () => {
    const shelter = makeShelter({ capacityPeople: 0 })
    const noAssignments = shelterUtilization(shelter, [], makeType())
    expect(noAssignments.utilizationPercent).toBe(0)
    expect(noAssignments.isOverCapacity).toBe(false)
    expect(noAssignments.fullAtAllTimes).toBe(true)
    expect(noAssignments.hasFreeCapacityAtAllTimes).toBe(false)
    expect(noAssignments.freeSlots).toEqual([])

    const withAssignments = shelterUtilization(
      shelter,
      [makeAssignment('a1', 3, [{ startMinute: 0, endMinute: 0 }])],
      makeType()
    )
    expect(withAssignments.assignedPeakPeople).toBe(3)
    expect(withAssignments.utilizationPercent).toBe(0)
    expect(withAssignments.isOverCapacity).toBe(true)
    expect(withAssignments.fullAtAllTimes).toBe(false)
    expect(withAssignments.hasFreeCapacityAtAllTimes).toBe(false)
  })

  it('resolves capacity from area source', () => {
    const shelter = makeShelter({
      capacitySource: 'area',
      areaM2: 20,
      capacityPeople: 999
    })
    const assignments = [makeAssignment('a1', 40, [{ startMinute: 0, endMinute: 0 }])]
    const result = shelterUtilization(shelter, assignments, makeType())
    expect(result.capacityPeople).toBe(80)
    expect(result.assignedPeakPeople).toBe(40)
    expect(result.utilizationPercent).toBe(50)
    expect(result.isOverCapacity).toBe(false)
  })

  it('falls back to type.defaultAreaM2 when areaM2 is missing', () => {
    const shelter = makeShelter({
      capacitySource: 'area',
      areaM2: undefined,
      capacityPeople: 0
    })
    const type = makeType({ defaultAreaM2: 40 })
    const result = shelterUtilization(shelter, [], type)
    expect(result.capacityPeople).toBe(160)
  })

  it('checks full and free flags across all seven days', () => {
    const shelter = makeShelter()
    const assignments = [makeAssignment('a1', 10, [{ startMinute: 0, endMinute: 0, days: [0] }])]
    const result = shelterUtilization(shelter, assignments, makeType())
    expect(result.assignedPeakPeople).toBe(10)
    expect(result.fullAtAllTimes).toBe(false)
    expect(result.hasFreeCapacityAtAllTimes).toBe(false)
    expect(result.freeSlots).toHaveLength(6)
    expect(result.freeSlots[0]).toEqual({
      startMinute: 0,
      endMinute: 1440,
      days: [1]
    })
  })

  it('reports no free slots when capacity is reached at any minute', () => {
    const shelter = makeShelter()
    const assignments = [
      makeAssignment('a1', 10, [
        { startMinute: 0, endMinute: 480 },
        { startMinute: 960, endMinute: 0 }
      ])
    ]
    const result = shelterUtilization(shelter, assignments, makeType())
    expect(result.fullAtAllTimes).toBe(false)
    expect(result.hasFreeCapacityAtAllTimes).toBe(false)
    expect(result.freeSlots).toHaveLength(7)
    expect(result.freeSlots[0]).toEqual({
      startMinute: 480,
      endMinute: 960,
      days: [0]
    })
  })

  it('handles empty assignments and invalid counts', () => {
    const shelter = makeShelter()
    const empty = shelterUtilization(shelter, [], makeType())
    expect(empty.assignedPeakPeople).toBe(0)
    expect(empty.utilizationPercent).toBe(0)
    expect(empty.isOverCapacity).toBe(false)
    expect(empty.fullAtAllTimes).toBe(false)
    expect(empty.hasFreeCapacityAtAllTimes).toBe(true)

    const invalid = shelterUtilization(
      shelter,
      [
        makeAssignment('a1', 0, [{ startMinute: 0, endMinute: 0 }]),
        makeAssignment('a2', Number.NaN, [{ startMinute: 0, endMinute: 0 }])
      ],
      makeType()
    )
    expect(invalid.assignedPeakPeople).toBe(0)
    expect(invalid.isOverCapacity).toBe(false)
  })
})
