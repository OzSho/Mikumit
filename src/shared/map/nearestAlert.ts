import type { ID, MapNode } from '../domain/types'

/**
 * Walks up from `nodeId` (inclusive of the node itself) and returns the first
 * node with an explicit `defaultAlertSeconds`. Returns null when the id is
 * unknown, the chain ends, or no ancestor defines a default.
 */
export function nearestAlertAncestor(nodeId: ID, nodes: readonly MapNode[]): MapNode | null {
  const byId = new Map<ID, MapNode>(nodes.map((node) => [node.id, node]))
  const visited = new Set<ID>()
  let current = byId.get(nodeId)

  while (current !== undefined && !visited.has(current.id)) {
    visited.add(current.id)
    if (current.defaultAlertSeconds !== undefined) return current
    if (current.parentId === null) break
    current = byId.get(current.parentId)
  }

  return null
}
