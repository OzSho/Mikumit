import { describe, expect, it } from 'vitest'
import type { ProjectData, Shelter } from '../domain/types'
import { countSheltersUsingType } from './shelterTypeUsage'

function shelter(id: string, typeId: string): Shelter {
  const now = '2026-01-01T00:00:00.000Z'
  return {
    id,
    typeId,
    mapNodeId: 'node-1',
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople: 4,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 62.4,
    radiusIsOverride: false,
    createdAt: now,
    updatedAt: now
  }
}

describe('countSheltersUsingType', () => {
  it('counts only shelters referencing the given type', () => {
    const project = {
      shelters: [shelter('s1', 'rehavam'), shelter('s2', 'rehavam'), shelter('s3', 'migunit')]
    } as Pick<ProjectData, 'shelters'>

    expect(countSheltersUsingType(project, 'rehavam')).toBe(2)
    expect(countSheltersUsingType(project, 'migunit')).toBe(1)
    expect(countSheltersUsingType(project, 'mamad')).toBe(0)
  })
})
