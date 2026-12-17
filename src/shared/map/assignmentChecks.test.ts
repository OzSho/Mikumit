import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type {
  Assignment,
  Group,
  Shelter,
  ShelterType
} from '../domain/types'
import {
  checkGroupPeakForHeadcount,
  checkProposedGroupPeak,
  checkProposedShelterUtilization,
  isSameAssignmentNode
} from './assignmentChecks'

const now = '2026-01-01T00:00:00.000Z'

function assignment(
  id: string,
  groupId: string,
  count: number,
  startMinute: number,
  endMinute: number,
  shelterId = 's1'
): Assignment {
  return {
    id,
    groupId,
    shelterId,
    count,
    timeWindows: [{ startMinute, endMinute }],
    createdAt: now,
    updatedAt: now
  }
}

function group(id: string, headcount: number, mapNodeId = 'node-1'): Group {
  return {
    id,
    label: id,
    headcount,
    location: { mapNodeId, position: { x: 0, y: 0 } },
    createdAt: now,
    updatedAt: now
  }
}

function shelter(id: string, mapNodeId = 'node-1', capacityPeople = 100): Shelter {
  return {
    id,
    typeId: 'rehavam',
    mapNodeId,
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 100,
    radiusIsOverride: false,
    createdAt: now,
    updatedAt: now
  }
}

const type: ShelterType = createEmptyProject().shelterTypes[0]

describe('checkGroupPeakForHeadcount', () => {
  it('blocks reducing headcount below the group peak concurrency', () => {
    const assignments = [assignment('a1', 'g1', 100, 480, 840)]

    expect(checkGroupPeakForHeadcount('g1', 50, assignments)).toEqual({
      peakPeople: 100,
      peakAtMinute: 480,
      headcount: 50,
      blocked: true
    })
  })

  it('allows saving when headcount equals or exceeds the peak', () => {
    const assignments = [assignment('a1', 'g1', 100, 480, 840)]

    expect(checkGroupPeakForHeadcount('g1', 100, assignments).blocked).toBe(false)
    expect(checkGroupPeakForHeadcount('g1', 200, assignments).blocked).toBe(false)
  })

  it('uses peak concurrency rather than sum of counts', () => {
    const assignments = [
      assignment('a1', 'g1', 100, 480, 840),
      assignment('a2', 'g1', 100, 840, 1320)
    ]

    const result = checkGroupPeakForHeadcount('g1', 100, assignments)
    expect(result.peakPeople).toBe(100)
    expect(result.blocked).toBe(false)
  })

  it('only counts assignments belonging to the group', () => {
    const assignments = [
      assignment('a1', 'g1', 40, 480, 840),
      assignment('a2', 'g2', 500, 480, 840)
    ]

    expect(checkGroupPeakForHeadcount('g1', 50, assignments).peakPeople).toBe(40)
  })
})

describe('checkProposedGroupPeak', () => {
  it('allows 100@08-14 + 100@14-22 in the same group (peak 100)', () => {
    const g = group('g1', 100)
    const existing = [assignment('a1', 'g1', 100, 480, 840, 's1')]
    const proposed = assignment('a2', 'g1', 100, 840, 1320, 's2')

    const result = checkProposedGroupPeak(g, existing, proposed)
    expect(result.peakPeople).toBe(100)
    expect(result.blocked).toBe(false)
  })

  it('blocks 100@08-14 + 100@12-18 in the same group (peak 200 at 12:00)', () => {
    const g = group('g1', 100)
    const existing = [assignment('a1', 'g1', 100, 480, 840, 's1')]
    const proposed = assignment('a2', 'g1', 100, 720, 1080, 's2')

    const result = checkProposedGroupPeak(g, existing, proposed)
    expect(result.peakPeople).toBe(200)
    expect(result.peakAtMinute).toBe(720)
    expect(result.blocked).toBe(true)
  })

  it('replaces an edited assignment instead of counting it twice', () => {
    const g = group('g1', 100)
    const existing = [
      assignment('a1', 'g1', 60, 480, 840, 's1'),
      assignment('a2', 'g1', 40, 480, 840, 's2')
    ]
    const edited = assignment('a1', 'g1', 50, 480, 840, 's1')

    const result = checkProposedGroupPeak(g, existing, edited)
    expect(result.peakPeople).toBe(90)
    expect(result.blocked).toBe(false)
  })
})

describe('checkProposedShelterUtilization', () => {
  it('warns when adding an assignment would overcapacity the shelter', () => {
    const s = shelter('s1', 'node-1', 50)
    const existing = [assignment('a1', 'g1', 40, 480, 840)]
    const proposed = assignment('a2', 'g2', 20, 480, 840)

    const result = checkProposedShelterUtilization(s, type, existing, proposed)
    expect(result.assignedPeakPeople).toBe(60)
    expect(result.capacityPeople).toBe(50)
    expect(result.isOverCapacity).toBe(true)
  })
})

describe('isSameAssignmentNode', () => {
  it('blocks a cross-node group/shelter pair', () => {
    expect(
      isSameAssignmentNode(group('g1', 10, 'node-1'), shelter('s1', 'node-2'))
    ).toBe(false)
    expect(
      isSameAssignmentNode(group('g1', 10, 'node-1'), shelter('s1', 'node-1'))
    ).toBe(true)
  })
})
