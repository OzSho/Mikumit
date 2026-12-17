import { pointInPolygon, uncoveredGroups } from '../domain/coverage'
import { activeCountAtMinute } from '../domain/time'
import type {
  Assignment,
  CoverageZone,
  Group,
  ID,
  ProjectData
} from '../domain/types'

const MINUTES_PER_DAY = 1440
const DAYS_PER_WEEK = 7

export interface UncoveredGroupRow {
  group: Group
  headcount: number
  covered: number
  uncovered: number
  spatialUncovered: boolean
  temporalUncovered: boolean
}

export function hasTemporalUndercoverage(
  group: Group,
  assignments: readonly Assignment[]
): boolean {
  const headcount = Number.isFinite(group.headcount) && group.headcount > 0 ? group.headcount : 0
  if (headcount <= 0) return false

  const list = [...assignments]
  for (let day = 0; day < DAYS_PER_WEEK; day += 1) {
    for (let minute = 0; minute < MINUTES_PER_DAY; minute += 1) {
      if (activeCountAtMinute(list, minute, day) < headcount) return true
    }
  }
  return false
}

/**
 * Worst-case temporal gap for a group: the maximum over the week of
 * max(0, headcount - activeCountAtMinute). Uses M2 activeCountAtMinute.
 */
export function worstTemporalGapHeadcount(
  headcount: number,
  assignments: readonly Assignment[]
): number {
  const safeHeadcount = Number.isFinite(headcount) && headcount > 0 ? headcount : 0
  if (safeHeadcount === 0) return 0
  const list = [...assignments]
  let worstGap = 0

  for (let day = 0; day < DAYS_PER_WEEK; day += 1) {
    for (let minute = 0; minute < MINUTES_PER_DAY; minute += 1) {
      const active = activeCountAtMinute(list, minute, day)
      const gap = Math.max(0, safeHeadcount - active)
      if (gap > worstGap) {
        worstGap = gap
        if (worstGap >= safeHeadcount) return worstGap
      }
    }
  }
  return worstGap
}

/**
 * Per-node loop around M2 uncoveredGroups, merged with the M6 temporal
 * undercoverage predicate. M2's signature and spatial semantics stay intact.
 */
export function collectUncoveredGroups(project: ProjectData): UncoveredGroupRow[] {
  const groupsByNode = new Map<ID, Group[]>()
  for (const group of project.groups) {
    const existing = groupsByNode.get(group.location.mapNodeId)
    if (existing === undefined) {
      groupsByNode.set(group.location.mapNodeId, [group])
    } else {
      existing.push(group)
    }
  }

  const rows: UncoveredGroupRow[] = []
  const assignmentsByGroup = new Map<ID, Assignment[]>()
  for (const assignment of project.assignments) {
    const existing = assignmentsByGroup.get(assignment.groupId)
    if (existing === undefined) {
      assignmentsByGroup.set(assignment.groupId, [assignment])
    } else {
      existing.push(assignment)
    }
  }

  for (const [nodeId, nodeGroups] of groupsByNode) {
    const nodeShelters = project.shelters.filter(
      (shelter) => shelter.mapNodeId === nodeId
    )
    const spatialRows = uncoveredGroups(nodeGroups, nodeShelters, project.assignments)
    const spatialByGroup = new Map(spatialRows.map((row) => [row.groupId, row]))

    for (const group of nodeGroups) {
      const spatial = spatialByGroup.get(group.id)
      const groupAssignments = assignmentsByGroup.get(group.id) ?? []
      const temporalUncovered = hasTemporalUndercoverage(group, groupAssignments)
      if (spatial === undefined && !temporalUncovered) continue

      rows.push({
        group,
        headcount: spatial?.headcount ?? group.headcount,
        covered: spatial?.assignedCovered ?? group.headcount,
        uncovered: spatial?.uncoveredHeadcount ?? 0,
        spatialUncovered: spatial !== undefined,
        temporalUncovered
      })
    }
  }

  return rows
}

export function filterUncoveredGroupsInZone(
  rows: readonly UncoveredGroupRow[],
  zone: CoverageZone
): UncoveredGroupRow[] {
  return rows.filter(
    (row) =>
      row.group.location.mapNodeId === zone.mapNodeId &&
      pointInPolygon(row.group.location.position, zone.polygon)
  )
}
