import { distance } from './geometry'
import type { Assignment, CoverageZone, Group, ID, Point2D, Shelter, ZoneMetrics } from './types'

const EPSILON = 1e-9

export function pointInPolygon(point: Point2D, polygon: Point2D[]): boolean {
  if (!isFinitePoint(point) || polygon.length < 3) return false
  if (polygon.some((vertex) => !isFinitePoint(vertex))) return false

  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j]
    const b = polygon[i]

    if (pointOnSegment(point, a, b)) return true

    const crossesRay = a.y > point.y !== b.y > point.y
    if (crossesRay) {
      const xIntersection = ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
      if (point.x < xIntersection) inside = !inside
    }
  }
  return inside
}

export function pointInRadius(
  point: Point2D,
  shelterCenter: Point2D,
  radiusMeters: number
): boolean {
  if (!isFinitePoint(point) || !isFinitePoint(shelterCenter)) return false
  if (!Number.isFinite(radiusMeters) || radiusMeters < 0) return false
  return distance(point, shelterCenter) <= radiusMeters
}

export function zoneMetrics(
  zone: CoverageZone,
  groups: Group[],
  shelters: Shelter[],
  assignments: Assignment[]
): ZoneMetrics {
  const groupsById = new Map<ID, Group>()
  const insideGroupIds = new Set<ID>()
  let demandPeople = 0

  for (const group of groups) {
    groupsById.set(group.id, group)
    if (pointInPolygon(group.location.position, zone.polygon)) {
      insideGroupIds.add(group.id)
      demandPeople += sanitizeCount(group.headcount)
    }
  }

  const sheltersById = new Map<ID, Shelter>(shelters.map((shelter) => [shelter.id, shelter]))
  let coveredPeople = 0

  for (const assignment of assignments) {
    if (!insideGroupIds.has(assignment.groupId)) continue
    const group = groupsById.get(assignment.groupId)
    if (!group) continue
    const shelter = sheltersById.get(assignment.shelterId)
    if (!shelter) continue

    if (pointInRadius(group.location.position, shelter.position, shelter.radiusMeters)) {
      coveredPeople += sanitizeCount(assignment.count)
    }
  }

  return {
    zoneId: zone.id,
    demandPeople,
    coveredPeople,
    coveragePercent: demandPeople === 0 ? 0 : (coveredPeople / demandPeople) * 100
  }
}

export function uncoveredGroups(
  groups: Group[],
  shelters: Shelter[],
  assignments: Assignment[]
): Array<{
  groupId: ID
  headcount: number
  assignedCovered: number
  unassigned: number
  uncoveredHeadcount: number
}> {
  const sheltersById = new Map<ID, Shelter>(shelters.map((shelter) => [shelter.id, shelter]))
  const assignmentsByGroup = new Map<ID, Assignment[]>()

  for (const assignment of assignments) {
    if (sanitizeCount(assignment.count) === 0) continue
    const groupAssignments = assignmentsByGroup.get(assignment.groupId) ?? []
    groupAssignments.push(assignment)
    assignmentsByGroup.set(assignment.groupId, groupAssignments)
  }

  const result: Array<{
    groupId: ID
    headcount: number
    assignedCovered: number
    unassigned: number
    uncoveredHeadcount: number
  }> = []

  for (const group of groups) {
    const headcount = sanitizeCount(group.headcount)
    const groupAssignments = assignmentsByGroup.get(group.id) ?? []

    let totalAssigned = 0
    let coveringAssigned = 0

    for (const assignment of groupAssignments) {
      const count = sanitizeCount(assignment.count)
      totalAssigned += count

      const shelter = sheltersById.get(assignment.shelterId)
      if (
        shelter &&
        pointInRadius(group.location.position, shelter.position, shelter.radiusMeters)
      ) {
        coveringAssigned += count
      }
    }

    const assignedCovered = Math.min(headcount, coveringAssigned)
    const unassigned = Math.max(0, headcount - totalAssigned)
    const uncoveredHeadcount = headcount - assignedCovered

    if (uncoveredHeadcount > 0) {
      result.push({
        groupId: group.id,
        headcount,
        assignedCovered,
        unassigned,
        uncoveredHeadcount
      })
    }
  }

  return result
}

function isFinitePoint(point: Point2D): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y)
}

function pointOnSegment(point: Point2D, a: Point2D, b: Point2D): boolean {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSquared = dx * dx + dy * dy

  if (lengthSquared <= EPSILON * EPSILON) {
    return distance(point, a) <= EPSILON
  }

  const projection = ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared
  const t = Math.min(1, Math.max(0, projection))
  const closestX = a.x + t * dx
  const closestY = a.y + t * dy
  return Math.hypot(point.x - closestX, point.y - closestY) <= EPSILON
}

function sanitizeCount(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}
