import { defaultRadiusMeters } from '../domain/radius'
import type { ID, ISODateTime, ProjectData, Shelter } from '../domain/types'
import { collectSubtreeIds } from './treePaths'

/**
 * Applies a root defaultAlertSeconds change and its shelter cascade as one
 * project update. Returns the same project reference when nothing changes.
 */
export function applyRootAlertCascade(
  project: ProjectData,
  rootNodeId: ID,
  newAlertSeconds: number,
  now: ISODateTime = new Date().toISOString()
): ProjectData {
  if (!Number.isFinite(newAlertSeconds) || newAlertSeconds <= 0) return project
  const rootNode = project.mapNodes.find((node) => node.id === rootNodeId)
  if (rootNode === undefined) return project

  const subtreeIds = collectSubtreeIds(project.mapNodes, rootNodeId)
  const newDefaultRadius = defaultRadiusMeters(
    newAlertSeconds,
    project.settings.walkSpeedMps,
    project.settings.safetyFactor
  )

  let anyShelterChanged = false
  const shelters = project.shelters.map((shelter): Shelter => {
    if (!subtreeIds.has(shelter.mapNodeId)) return shelter
    if (shelter.alertSource !== 'mapDefault') return shelter

    let nextRadiusMeters = shelter.radiusMeters
    let nextRadiusIsOverride = shelter.radiusIsOverride

    if (!shelter.radiusIsOverride) {
      nextRadiusMeters = newDefaultRadius
    } else if (shelter.radiusMeters > newDefaultRadius) {
      nextRadiusMeters = newDefaultRadius
      nextRadiusIsOverride = false
    }

    if (
      newAlertSeconds === shelter.alertSeconds &&
      nextRadiusMeters === shelter.radiusMeters &&
      nextRadiusIsOverride === shelter.radiusIsOverride
    ) {
      return shelter
    }

    anyShelterChanged = true
    return {
      ...shelter,
      alertSeconds: newAlertSeconds,
      radiusMeters: nextRadiusMeters,
      radiusIsOverride: nextRadiusIsOverride,
      updatedAt: now
    }
  })

  const rootChanged = rootNode.defaultAlertSeconds !== newAlertSeconds
  if (!rootChanged && !anyShelterChanged) return project

  return {
    ...project,
    mapNodes: rootChanged
      ? project.mapNodes.map((node) =>
          node.id === rootNodeId ? { ...node, defaultAlertSeconds: newAlertSeconds } : node
        )
      : project.mapNodes,
    shelters: anyShelterChanged ? shelters : project.shelters
  }
}
