import type {
  AlertZone,
  Assignment,
  CoverageZone,
  Group,
  ID,
  MapNode,
  ProjectData,
  Shelter,
  ShelterType
} from '../domain/types'
import { rootOf } from '../map/treePaths'

export type EntityKind =
  | 'shelterTypes'
  | 'shelters'
  | 'groups'
  | 'assignments'
  | 'coverageZones'
  | 'alertZones'
  | 'mapNodes'

export interface MergeConflict {
  kind: EntityKind
  id: ID
  localLabel?: string
  incomingLabel?: string
}

export interface MergePlan {
  merged: ProjectData
  conflicts: MergeConflict[]
  addedCounts: Record<EntityKind, number>
  unchangedCounts: Record<EntityKind, number>
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => canonicalize(item))
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>
    const result: Record<string, unknown> = {}
    for (const key of Object.keys(record).sort()) {
      const item = record[key]
      if (item !== undefined) {
        result[key] = canonicalize(item)
      }
    }
    return result
  }
  return value
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalize(value))
}

export function deepEqual(a: unknown, b: unknown): boolean {
  return canonicalJson(a) === canonicalJson(b)
}

function emptyCounts(): Record<EntityKind, number> {
  return {
    shelterTypes: 0,
    shelters: 0,
    groups: 0,
    assignments: 0,
    coverageZones: 0,
    alertZones: 0,
    mapNodes: 0
  }
}

function labelOf(kind: EntityKind, item: unknown): string | undefined {
  if (typeof item !== 'object' || item === null) return undefined
  const record = item as Record<string, unknown>
  switch (kind) {
    case 'shelterTypes':
      return typeof record.name === 'string' ? record.name : undefined
    case 'shelters':
      return typeof record.label === 'string' ? record.label : undefined
    case 'groups':
      return typeof record.label === 'string' ? record.label : undefined
    case 'assignments':
      return undefined
    case 'coverageZones':
      return typeof record.name === 'string' ? record.name : undefined
    case 'alertZones':
      return typeof record.name === 'string' ? record.name : undefined
    case 'mapNodes':
      return typeof record.name === 'string' ? record.name : undefined
  }
}

function mergeEntities<T extends { id: ID }>(
  kind: EntityKind,
  localItems: readonly T[],
  incomingItems: readonly T[],
  conflicts: MergeConflict[],
  addedCounts: Record<EntityKind, number>,
  unchangedCounts: Record<EntityKind, number>
): T[] {
  const localById = new Map<ID, T>(localItems.map((item) => [item.id, item]))
  const merged = [...localItems]

  for (const incoming of incomingItems) {
    const local = localById.get(incoming.id)
    if (local === undefined) {
      merged.push(incoming)
      addedCounts[kind] += 1
      continue
    }

    if (deepEqual(local, incoming)) {
      unchangedCounts[kind] += 1
      continue
    }

    const conflict: MergeConflict = { kind, id: incoming.id }
    const localLabel = labelOf(kind, local)
    const incomingLabel = labelOf(kind, incoming)
    if (localLabel !== undefined) conflict.localLabel = localLabel
    if (incomingLabel !== undefined) conflict.incomingLabel = incomingLabel
    conflicts.push(conflict)
  }

  return merged
}

function rootIdFor(nodes: readonly MapNode[]): ID | null {
  if (nodes.length === 0) return null
  const directRoot = nodes.find((node) => node.parentId === null)
  if (directRoot !== undefined) return directRoot.id
  try {
    return rootOf(nodes, nodes[0].id).id
  } catch {
    return null
  }
}

function resolveMergedActiveNodeId(
  localActiveId: ID | null,
  mergedNodes: readonly MapNode[]
): ID | null {
  if (
    localActiveId !== null &&
    mergedNodes.some((node) => node.id === localActiveId)
  ) {
    return localActiveId
  }
  return rootIdFor(mergedNodes)
}

export function planMerge(local: ProjectData, incoming: ProjectData): MergePlan {
  const conflicts: MergeConflict[] = []
  const addedCounts = emptyCounts()
  const unchangedCounts = emptyCounts()

  const shelterTypes = mergeEntities<ShelterType>(
    'shelterTypes',
    local.shelterTypes,
    incoming.shelterTypes,
    conflicts,
    addedCounts,
    unchangedCounts
  )
  const shelters = mergeEntities<Shelter>(
    'shelters',
    local.shelters,
    incoming.shelters,
    conflicts,
    addedCounts,
    unchangedCounts
  )
  const groups = mergeEntities<Group>(
    'groups',
    local.groups,
    incoming.groups,
    conflicts,
    addedCounts,
    unchangedCounts
  )
  const assignments = mergeEntities<Assignment>(
    'assignments',
    local.assignments,
    incoming.assignments,
    conflicts,
    addedCounts,
    unchangedCounts
  )
  const coverageZones = mergeEntities<CoverageZone>(
    'coverageZones',
    local.coverageZones,
    incoming.coverageZones,
    conflicts,
    addedCounts,
    unchangedCounts
  )
  const alertZones = mergeEntities<AlertZone>(
    'alertZones',
    local.alertZones,
    incoming.alertZones,
    conflicts,
    addedCounts,
    unchangedCounts
  )
  const mapNodes = mergeEntities<MapNode>(
    'mapNodes',
    local.mapNodes,
    incoming.mapNodes,
    conflicts,
    addedCounts,
    unchangedCounts
  )

  const merged: ProjectData = {
    ...local,
    meta: local.meta,
    settings: local.settings,
    shelterTypes,
    shelters,
    groups,
    assignments,
    coverageZones,
    alertZones,
    mapNodes,
    activeMapNodeId: resolveMergedActiveNodeId(local.activeMapNodeId, mapNodes)
  }

  return { merged, conflicts, addedCounts, unchangedCounts }
}
