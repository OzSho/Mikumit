import { shelterUtilization } from '../domain/time'
import type {
  Assignment,
  ID,
  MapNode,
  Shelter,
  ShelterType,
  ShelterUtilization
} from '../domain/types'
import { isDescendantOrSelf, positionForAggregation } from './aggregation'
import { shelterMatchesSearch } from './visibility'

export interface FilterSheltersOptions {
  searchQuery: string
  full: boolean
  available: boolean
  activeNodeId: ID | null
  nodes: readonly MapNode[]
  typesById: Readonly<Record<ID, ShelterType>>
}

export function buildShelterUtilizations(
  shelters: readonly Shelter[],
  assignments: readonly Assignment[],
  typesById: Readonly<Record<ID, ShelterType>>
): Record<ID, ShelterUtilization> {
  const result: Record<ID, ShelterUtilization> = {}
  for (const shelter of shelters) {
    const type = typesById[shelter.typeId]
    if (type === undefined) continue
    result[shelter.id] = shelterUtilization(shelter, [...assignments], type)
  }
  return result
}

export function filterShelters(
  shelters: readonly Shelter[],
  utilizations: Readonly<Record<ID, ShelterUtilization>>,
  options: FilterSheltersOptions
): Shelter[] {
  if (options.activeNodeId === null) return []
  const activeNodeId = options.activeNodeId

  return shelters.filter((shelter) => {
    if (
      !isDescendantOrSelf(shelter.mapNodeId, activeNodeId, options.nodes) ||
      positionForAggregation(
        { x: 0, y: 0 },
        shelter.mapNodeId,
        activeNodeId,
        options.nodes
      ) === null
    ) {
      return false
    }
    if (
      !shelterMatchesSearch(
        shelter,
        options.typesById[shelter.typeId],
        options.searchQuery
      )
    ) {
      return false
    }
    if (!options.full && !options.available) return true

    const utilization = utilizations[shelter.id]
    if (utilization === undefined) return false
    const fullMatch = utilization.isOverCapacity || utilization.fullAtAllTimes
    const availableMatch =
      utilization.hasFreeCapacityAtAllTimes || utilization.utilizationPercent < 100

    if (options.full && options.available) return fullMatch || availableMatch
    if (options.full) return fullMatch
    return availableMatch
  })
}
