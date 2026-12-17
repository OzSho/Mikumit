import type { ID, MapNode, ProjectData } from '../domain/types'
import {
  collectSubtreeIds,
  countNodeReferences,
  type NodeReferenceCounts
} from './treePaths'

export interface DeleteMapNodePlan {
  node: MapNode
  deletedIds: Set<ID>
  references: NodeReferenceCounts
  nextActiveNodeId: ID | null
}

export interface DeleteMapNodeResult {
  project: ProjectData
  deletedIds: Set<ID>
  nextActiveNodeId: ID | null
}

export type DeleteMapNodeBlockReason = 'map.rootNotDeletable'

export interface DeleteMapNodePermission {
  allowed: boolean
  reason?: DeleteMapNodeBlockReason
}

export function canDeleteMapNode(node: MapNode): DeleteMapNodePermission {
  void node
  return { allowed: true }
}

export function planDeleteMapNode(project: ProjectData, nodeId: ID): DeleteMapNodePlan | null {
  const node = project.mapNodes.find((candidate) => candidate.id === nodeId)
  if (node === undefined) return null
  if (!canDeleteMapNode(node).allowed) return null

  const deletedIds = collectSubtreeIds(project.mapNodes, nodeId)
  const references = countNodeReferences(project, deletedIds)
  const remaining = project.mapNodes.filter((candidate) => !deletedIds.has(candidate.id))

  let nextActiveNodeId = project.activeMapNodeId
  const activeStillExists =
    nextActiveNodeId !== null &&
    !deletedIds.has(nextActiveNodeId) &&
    remaining.some((candidate) => candidate.id === nextActiveNodeId)

  if (!activeStillExists) {
    const parentRemains =
      node.parentId !== null &&
      !deletedIds.has(node.parentId) &&
      remaining.some((candidate) => candidate.id === node.parentId)
    if (parentRemains) {
      nextActiveNodeId = node.parentId
    } else {
      const fallbackRoot = remaining.find((candidate) => candidate.parentId === null)
      nextActiveNodeId = fallbackRoot?.id ?? null
    }
  }

  return { node, deletedIds, references, nextActiveNodeId }
}

export function deleteMapNodeSubtree(project: ProjectData, nodeId: ID): DeleteMapNodeResult | null {
  const plan = planDeleteMapNode(project, nodeId)
  if (plan === null) return null

  const deletedShelterIds = new Set<ID>()
  for (const shelter of project.shelters) {
    if (plan.deletedIds.has(shelter.mapNodeId)) deletedShelterIds.add(shelter.id)
  }
  const deletedGroupIds = new Set<ID>()
  for (const group of project.groups) {
    if (plan.deletedIds.has(group.location.mapNodeId)) deletedGroupIds.add(group.id)
  }

  return {
    project: {
      ...project,
      mapNodes: project.mapNodes.filter((node) => !plan.deletedIds.has(node.id)),
      shelters: project.shelters.filter((shelter) => !deletedShelterIds.has(shelter.id)),
      groups: project.groups.filter((group) => !deletedGroupIds.has(group.id)),
      coverageZones: project.coverageZones.filter((zone) => !plan.deletedIds.has(zone.mapNodeId)),
      assignments: project.assignments.filter(
        (assignment) =>
          !deletedShelterIds.has(assignment.shelterId) &&
          !deletedGroupIds.has(assignment.groupId)
      ),
      activeMapNodeId: plan.nextActiveNodeId
    },
    deletedIds: plan.deletedIds,
    nextActiveNodeId: plan.nextActiveNodeId
  }
}
