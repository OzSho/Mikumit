import type { ID, ProjectData } from '../domain/types'

export function countSheltersUsingType(
  project: Pick<ProjectData, 'shelters'>,
  typeId: ID
): number {
  return project.shelters.filter((shelter) => shelter.typeId === typeId).length
}
