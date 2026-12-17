import { zoneMetrics } from '../domain/coverage'
import type { CoverageZone, Group, ProjectData, Shelter, ZoneMetrics } from '../domain/types'
import { isDescendantOrSelf, positionForAggregation } from './aggregation'

/**
 * Node-aggregating wrapper around M2 zoneMetrics. M2 receives copied groups
 * and shelters from the zone's own node and its descendants, transformed into
 * the zone node's frame; M2's signature and formulas stay intact. If the zone
 * node is absent (legacy fixtures with no mapNodes), falls back to same-node
 * entities unchanged.
 */
export function zoneMetricsForNode(
  zone: CoverageZone,
  project: ProjectData
): ZoneMetrics {
  const nodes = project.mapNodes
  const targetExists = nodes.some((node) => node.id === zone.mapNodeId)

  if (!targetExists) {
    const groups = project.groups.filter(
      (group) => group.location.mapNodeId === zone.mapNodeId
    )
    const shelters = project.shelters.filter(
      (shelter) => shelter.mapNodeId === zone.mapNodeId
    )
    return zoneMetrics(zone, groups, shelters, project.assignments)
  }

  const groups: Group[] = project.groups.flatMap((group) => {
    if (!isDescendantOrSelf(group.location.mapNodeId, zone.mapNodeId, nodes)) return []
    const position = positionForAggregation(
      group.location.position,
      group.location.mapNodeId,
      zone.mapNodeId,
      nodes
    )
    if (position === null) return []
    return [
      {
        ...group,
        location: {
          ...group.location,
          position
        }
      }
    ]
  })

  const shelters: Shelter[] = project.shelters.flatMap((shelter) => {
    if (!isDescendantOrSelf(shelter.mapNodeId, zone.mapNodeId, nodes)) return []
    const position = positionForAggregation(
      shelter.position,
      shelter.mapNodeId,
      zone.mapNodeId,
      nodes
    )
    if (position === null) return []
    return [{ ...shelter, position }]
  })

  return zoneMetrics(zone, groups, shelters, project.assignments)
}
