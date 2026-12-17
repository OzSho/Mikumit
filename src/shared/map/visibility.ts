import type { CoverageZone, Group, ID, MapNode, Shelter, ShelterType } from '../domain/types'
import { isDescendantOrSelf, positionForAggregation } from './aggregation'

export interface EntityVisibilityFlags {
  shelters: boolean
  groups: boolean
  radiusCircles: boolean
  coverageZones: boolean
}

export interface EntityQueryContext {
  mapNodeId: ID | null
  nodes: readonly MapNode[]
  layerVisibility: EntityVisibilityFlags
  searchQuery: string
}

const SEARCH_LOCALE = 'he'

function visibleInNodeSubtree(
  entityNodeId: ID,
  targetNodeId: ID | null,
  nodes: readonly MapNode[]
): boolean {
  if (targetNodeId === null) return false
  if (!isDescendantOrSelf(entityNodeId, targetNodeId, nodes)) return false
  return (
    positionForAggregation({ x: 0, y: 0 }, entityNodeId, targetNodeId, nodes) !== null
  )
}

export function normalizeSearchQuery(query: string): string {
  return query.trim().toLocaleLowerCase(SEARCH_LOCALE)
}

export function matchesSearch(haystack: string | undefined, normalizedQuery: string): boolean {
  if (normalizedQuery.length === 0) return true
  if (haystack === undefined) return false
  return haystack.toLocaleLowerCase(SEARCH_LOCALE).includes(normalizedQuery)
}

export function shelterMatchesSearch(
  shelter: Shelter,
  type: ShelterType | undefined,
  query: string
): boolean {
  const normalized = normalizeSearchQuery(query)
  return matchesSearch(shelter.label, normalized) || matchesSearch(type?.name, normalized)
}

export function groupMatchesSearch(group: Group, query: string): boolean {
  return matchesSearch(group.label, normalizeSearchQuery(query))
}

export function visibleSheltersForNode(
  shelters: readonly Shelter[],
  typesById: Record<ID, ShelterType>,
  ctx: EntityQueryContext
): Shelter[] {
  if (!ctx.layerVisibility.shelters || ctx.mapNodeId === null) return []
  const normalized = normalizeSearchQuery(ctx.searchQuery)
  const nodeId = ctx.mapNodeId
  return shelters.filter(
    (shelter) =>
      visibleInNodeSubtree(shelter.mapNodeId, nodeId, ctx.nodes) &&
      (matchesSearch(shelter.label, normalized) ||
        matchesSearch(typesById[shelter.typeId]?.name, normalized))
  )
}

export function visibleGroupsForNode(groups: readonly Group[], ctx: EntityQueryContext): Group[] {
  if (!ctx.layerVisibility.groups || ctx.mapNodeId === null) return []
  const normalized = normalizeSearchQuery(ctx.searchQuery)
  const nodeId = ctx.mapNodeId
  return groups.filter(
    (group) =>
      visibleInNodeSubtree(group.location.mapNodeId, nodeId, ctx.nodes) &&
      matchesSearch(group.label, normalized)
  )
}

export function visibleZonesForNode(
  zones: readonly CoverageZone[],
  ctx: EntityQueryContext
): CoverageZone[] {
  if (!ctx.layerVisibility.coverageZones || ctx.mapNodeId === null) return []
  const nodeId = ctx.mapNodeId
  return zones.filter((zone) => visibleInNodeSubtree(zone.mapNodeId, nodeId, ctx.nodes))
}

export function radiusSheltersForNode(
  shelters: readonly Shelter[],
  typesById: Record<ID, ShelterType>,
  ctx: EntityQueryContext
): Shelter[] {
  if (!ctx.layerVisibility.radiusCircles || ctx.mapNodeId === null) return []
  const normalized = normalizeSearchQuery(ctx.searchQuery)
  const nodeId = ctx.mapNodeId
  return shelters.filter(
    (shelter) =>
      visibleInNodeSubtree(shelter.mapNodeId, nodeId, ctx.nodes) &&
      (matchesSearch(shelter.label, normalized) ||
        matchesSearch(typesById[shelter.typeId]?.name, normalized))
  )
}
