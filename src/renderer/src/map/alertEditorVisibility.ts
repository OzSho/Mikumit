import type { MapNode } from '../../../shared/domain/types'

/**
 * S0 visibility: image roots edit their default alert time; vector roots do
 * not (country-level). Vector depth 1+ nodes edit theirs; image depth 1+ never
 * store a default and stay hidden.
 */
export function shouldShowDefaultAlertEditor(node: MapNode): boolean {
  const isRoot = node.parentId === null && node.depth === 0
  return node.vector !== undefined ? !isRoot : isRoot
}
