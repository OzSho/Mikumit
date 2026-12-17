import { shelterUtilization } from '../domain/time'
import { peakConcurrency } from '../domain/time'
import type {
  Assignment,
  Group,
  ID,
  Shelter,
  ShelterType,
  ShelterUtilization
} from '../domain/types'

export interface GroupPeakCheck {
  peakPeople: number
  peakAtMinute: number
  headcount: number
  blocked: boolean
}

export interface ProposedGroupPeak extends GroupPeakCheck {}

export function checkGroupPeakForHeadcount(
  groupId: ID,
  headcount: number,
  assignments: readonly Assignment[]
): GroupPeakCheck {
  const groupAssignments = assignments.filter((assignment) => assignment.groupId === groupId)
  const { peakPeople, peakAtMinute } = peakConcurrency([...groupAssignments])
  return {
    peakPeople,
    peakAtMinute,
    headcount,
    blocked: peakPeople > headcount
  }
}

export function checkProposedGroupPeak(
  group: Group,
  existingAssignments: readonly Assignment[],
  proposed: Assignment
): ProposedGroupPeak {
  const groupAssignments = [
    ...existingAssignments.filter(
      (assignment) => assignment.groupId === group.id && assignment.id !== proposed.id
    ),
    proposed
  ]
  const { peakPeople, peakAtMinute } = peakConcurrency(groupAssignments)
  return {
    peakPeople,
    peakAtMinute,
    headcount: group.headcount,
    blocked: peakPeople > group.headcount
  }
}

export function checkProposedShelterUtilization(
  shelter: Shelter,
  shelterType: ShelterType,
  existingAssignments: readonly Assignment[],
  proposed: Assignment
): ShelterUtilization {
  const shelterAssignments = [
    ...existingAssignments.filter(
      (assignment) => assignment.shelterId === shelter.id && assignment.id !== proposed.id
    ),
    proposed
  ]
  return shelterUtilization(shelter, shelterAssignments, shelterType)
}

export function isSameAssignmentNode(group: Group, shelter: Shelter): boolean {
  return group.location.mapNodeId === shelter.mapNodeId
}
