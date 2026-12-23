import { isVectorSourceValid } from './vector/vectorNodes'
import {
  DOMAIN_DEFAULTS,
  type CoverageZone,
  type ID,
  type MapNode,
  type MapNodeKind,
  type ProjectData
} from '../domain/types'

export type AddChildBlockReason = 'map.depthLimit' | 'map.parentUncalibrated'

export interface AddChildPermission {
  allowed: boolean
  reason?: AddChildBlockReason
}

export interface NodeReferenceCounts {
  nodes: number
  shelters: number
  groups: number
  coverageZones: number
  assignments: number
  total: number
}

const ERROR_NODE_NOT_FOUND = 'map.nodeNotFound'
const ERROR_INVALID_DEPTH = 'map.invalidDepth'

export function kindForDepth(depth: number): MapNodeKind {
  if (!Number.isInteger(depth) || depth < 0 || depth > DOMAIN_DEFAULTS.maxMapDepth) {
    throw new RangeError(ERROR_INVALID_DEPTH)
  }
  switch (depth) {
    case 0:
      return 'place'
    case 1:
      return 'area'
    case 2:
      return 'building'
    default:
      return 'custom'
  }
}

export function childrenOf(nodes: readonly MapNode[], parentId: ID | null): MapNode[] {
  return nodes.filter((node) => node.parentId === parentId)
}

export function buildBreadcrumb(nodes: readonly MapNode[], currentNodeId: ID): MapNode[] {
  const byId = new Map<ID, MapNode>(nodes.map((node) => [node.id, node]))
  const current = byId.get(currentNodeId)
  if (!current) return []

  const chain: MapNode[] = []
  const visited = new Set<ID>()
  let node: MapNode | undefined = current

  while (node !== undefined && !visited.has(node.id)) {
    visited.add(node.id)
    chain.push(node)
    if (node.parentId === null) break
    node = byId.get(node.parentId)
  }

  chain.reverse()
  return chain
}

export function rootOf(nodes: readonly MapNode[], nodeId: ID): MapNode {
  const byId = new Map<ID, MapNode>(nodes.map((node) => [node.id, node]))
  const start = byId.get(nodeId)
  if (!start) throw new Error(ERROR_NODE_NOT_FOUND)

  const visited = new Set<ID>()
  let current = start

  while (true) {
    visited.add(current.id)
    if (current.parentId === null) return current
    const parent = byId.get(current.parentId)
    if (!parent || visited.has(parent.id)) return current
    current = parent
  }
}

export function canAddChild(node: MapNode): AddChildPermission {
  if (node.depth >= DOMAIN_DEFAULTS.maxMapDepth) {
    return { allowed: false, reason: 'map.depthLimit' }
  }
  if (isVectorSourceValid(node.vector)) return { allowed: true }
  const pixelsPerMeter = node.calibration?.pixelsPerMeter
  if (
    typeof pixelsPerMeter !== 'number' ||
    !Number.isFinite(pixelsPerMeter) ||
    pixelsPerMeter <= 0
  ) {
    return { allowed: false, reason: 'map.parentUncalibrated' }
  }
  return { allowed: true }
}

export function collectSubtreeIds(nodes: readonly MapNode[], rootId: ID): Set<ID> {
  const byId = new Map<ID, MapNode>(nodes.map((node) => [node.id, node]))
  if (!byId.has(rootId)) return new Set<ID>()

  const childrenByParent = new Map<ID, MapNode[]>()
  for (const node of nodes) {
    if (node.parentId === null) continue
    const siblings = childrenByParent.get(node.parentId)
    if (siblings === undefined) {
      childrenByParent.set(node.parentId, [node])
    } else {
      siblings.push(node)
    }
  }

  const collected = new Set<ID>()
  const stack: ID[] = [rootId]
  while (stack.length > 0) {
    const id = stack.pop() as ID
    if (collected.has(id)) continue
    collected.add(id)
    const children = childrenByParent.get(id)
    if (children === undefined) continue
    for (const child of children) {
      if (!collected.has(child.id)) stack.push(child.id)
    }
  }

  return collected
}

export function countNodeReferences(
  project: ProjectData,
  nodeIds: ReadonlySet<ID>
): NodeReferenceCounts {
  const shelterIds = new Set<ID>()
  const groupIds = new Set<ID>()

  for (const shelter of project.shelters) {
    if (nodeIds.has(shelter.mapNodeId)) shelterIds.add(shelter.id)
  }
  for (const group of project.groups) {
    if (nodeIds.has(group.location.mapNodeId)) groupIds.add(group.id)
  }

  const shelters = shelterIds.size
  const groups = groupIds.size
  const coverageZones = project.coverageZones.filter((zone: CoverageZone) =>
    nodeIds.has(zone.mapNodeId)
  ).length
  const nodes = project.mapNodes.filter((node) => nodeIds.has(node.id)).length
  const assignments = project.assignments.filter(
    (assignment) => shelterIds.has(assignment.shelterId) || groupIds.has(assignment.groupId)
  ).length

  return {
    nodes,
    shelters,
    groups,
    coverageZones,
    assignments,
    total: shelters + groups + coverageZones + assignments
  }
}
