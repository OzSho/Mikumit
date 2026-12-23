import type { ID, MapNode, Point2D } from '../domain/types'
import { isVectorSourceValid } from './vector/vectorNodes'

export function isCalibratedMapNode(node: MapNode): boolean {
  if (isVectorSourceValid(node.vector)) return true
  const pixelsPerMeter = node.calibration?.pixelsPerMeter
  return typeof pixelsPerMeter === 'number' && Number.isFinite(pixelsPerMeter) && pixelsPerMeter > 0
}

export function isDescendantOrSelf(nodeId: ID, ancestorId: ID, nodes: readonly MapNode[]): boolean {
  const byId = new Map<ID, MapNode>(nodes.map((node) => [node.id, node]))
  const start = byId.get(nodeId)
  if (start === undefined) return false

  const visited = new Set<ID>()
  let current: MapNode | undefined = start

  while (current !== undefined && !visited.has(current.id)) {
    if (current.id === ancestorId) return true
    visited.add(current.id)
    if (current.parentId === null) return false
    current = byId.get(current.parentId)
  }

  return false
}

export function positionInFrame(
  pos: Point2D,
  entityNodeId: ID,
  targetNodeId: ID,
  nodes: readonly MapNode[]
): Point2D | null {
  const byId = new Map<ID, MapNode>(nodes.map((node) => [node.id, node]))
  if (!byId.has(entityNodeId) || !byId.has(targetNodeId)) return null

  const visited = new Set<ID>()
  let current = entityNodeId
  let point: Point2D = { x: pos.x, y: pos.y }

  while (current !== targetNodeId) {
    if (visited.has(current)) return null
    visited.add(current)

    const node = byId.get(current)
    if (node === undefined || node.parentId === null) return null
    if (node.anchorOnParent === undefined) return null
    if (!Number.isFinite(node.anchorOnParent.x) || !Number.isFinite(node.anchorOnParent.y)) {
      return null
    }

    point = {
      x: point.x + node.anchorOnParent.x,
      y: point.y + node.anchorOnParent.y
    }
    current = node.parentId
  }

  return point
}

/**
 * Transforms an entity position into targetNodeId's frame for F3 aggregation.
 * Entities on the target node need no transform and are always returned.
 * Descendant entities are skipped (null) when their upward chain to the target
 * contains an uncalibrated node or a missing anchor, because summing anchors
 * through an uncalibrated frame would mix pixel units into meter coordinates.
 */
export function positionForAggregation(
  pos: Point2D,
  entityNodeId: ID,
  targetNodeId: ID,
  nodes: readonly MapNode[]
): Point2D | null {
  const byId = new Map<ID, MapNode>(nodes.map((node) => [node.id, node]))
  const entityNode = byId.get(entityNodeId)
  const targetNode = byId.get(targetNodeId)
  if (entityNode === undefined || targetNode === undefined) return null

  if (entityNodeId === targetNodeId) {
    return { x: pos.x, y: pos.y }
  }

  const visited = new Set<ID>()
  let current = entityNodeId
  while (current !== targetNodeId) {
    if (visited.has(current)) return null
    visited.add(current)

    const node = byId.get(current)
    if (node === undefined || node.parentId === null) return null
    if (!isCalibratedMapNode(node)) return null
    if (node.anchorOnParent === undefined) return null
    current = node.parentId
  }

  return positionInFrame(pos, entityNodeId, targetNodeId, nodes)
}
