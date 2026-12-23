import { defaultRadiusMeters } from '../domain/radius'
import type { ID, ISODateTime, ProjectData, Shelter } from '../domain/types'
import { nearestAlertAncestor } from './nearestAlert'
import { collectSubtreeIds } from './treePaths'

/**
 * Applies a map node's defaultAlertSeconds change (or clear) and its shelter
 * cascade as one project update. Only shelters in the changed node's subtree
 * with `alertSource: 'mapDefault'` whose nearest ancestor with a default is
 * affected by this node are updated. Returns the same project reference when
 * nothing changes.
 */
export function applyAlertCascade(
  project: ProjectData,
  nodeId: ID,
  newAlertSeconds: number | undefined,
  now: ISODateTime = new Date().toISOString()
): ProjectData {
  if (
    newAlertSeconds !== undefined &&
    (!Number.isFinite(newAlertSeconds) || newAlertSeconds <= 0)
  ) {
    return project
  }
  const changedNode = project.mapNodes.find((node) => node.id === nodeId)
  if (changedNode === undefined) return project
  if (changedNode.defaultAlertSeconds === newAlertSeconds) return project

  const nextNodes = project.mapNodes.map((node) =>
    node.id === nodeId ? { ...node, defaultAlertSeconds: newAlertSeconds } : node
  )
  const subtreeIds = collectSubtreeIds(nextNodes, nodeId)

  let anyShelterChanged = false
  const shelters = project.shelters.map((shelter): Shelter => {
    if (!subtreeIds.has(shelter.mapNodeId)) return shelter
    if (shelter.alertSource !== 'mapDefault') return shelter

    const previousNearest = nearestAlertAncestor(shelter.mapNodeId, project.mapNodes)
    const nextNearest = nearestAlertAncestor(shelter.mapNodeId, nextNodes)
    const wasNearest = previousNearest?.id === nodeId
    const isNearest = nextNearest?.id === nodeId
    if (!wasNearest && !isNearest) return shelter

    const targetAlertSeconds =
      nextNearest?.defaultAlertSeconds ?? project.settings.fallbackAlertSeconds
    const newDefaultRadius = defaultRadiusMeters(
      targetAlertSeconds,
      project.settings.walkSpeedMps,
      project.settings.safetyFactor
    )

    let nextRadiusMeters = shelter.radiusMeters
    let nextRadiusIsOverride = shelter.radiusIsOverride

    if (!shelter.radiusIsOverride) {
      nextRadiusMeters = newDefaultRadius
    } else if (shelter.radiusMeters > newDefaultRadius) {
      nextRadiusMeters = newDefaultRadius
      nextRadiusIsOverride = false
    }

    if (
      targetAlertSeconds === shelter.alertSeconds &&
      nextRadiusMeters === shelter.radiusMeters &&
      nextRadiusIsOverride === shelter.radiusIsOverride
    ) {
      return shelter
    }

    anyShelterChanged = true
    return {
      ...shelter,
      alertSeconds: targetAlertSeconds,
      radiusMeters: nextRadiusMeters,
      radiusIsOverride: nextRadiusIsOverride,
      updatedAt: now
    }
  })

  return {
    ...project,
    mapNodes: nextNodes,
    shelters: anyShelterChanged ? shelters : project.shelters
  }
}

/** @deprecated Use applyAlertCascade; kept as an alias for existing callers. */
export const applyRootAlertCascade = applyAlertCascade
