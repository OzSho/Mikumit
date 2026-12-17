import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import {
  CUSTOM_POLYGON_TYPE_ID,
  buildCustomPolygonShelterType,
  ensureCustomPolygonType,
  preservedCapacityOnResize,
  resizeCustomPolygonGeometry
} from './customPolygon'

describe('customPolygon helpers (M11)', () => {
  it('builds the hidden placeholder type', () => {
    expect(buildCustomPolygonShelterType()).toEqual({
      id: CUSTOM_POLYGON_TYPE_ID,
      name: 'פוליגון מותאם',
      builtIn: true,
      hidden: true,
      m2PerPerson: 0.25,
      footprint: { kind: 'polygon', points: [] },
      color: '#455A64'
    })
  })

  it('ensures the placeholder type is added once', () => {
    const project = createEmptyProject()
    const typesWithout = project.shelterTypes.filter((type) => type.id !== CUSTOM_POLYGON_TYPE_ID)
    expect(typesWithout).toHaveLength(5)

    const ensured = ensureCustomPolygonType(typesWithout)
    expect(ensured).toHaveLength(6)
    expect(ensured.some((type) => type.id === CUSTOM_POLYGON_TYPE_ID)).toBe(true)
    expect(ensureCustomPolygonType(ensured)).toHaveLength(6)
    expect(ensureCustomPolygonType(project.shelterTypes)).toHaveLength(6)
  })
})

describe('custom polygon resize helpers (M11 S4b)', () => {
  it('scales polygon vertices around the centroid to the target size and recomputes area', () => {
    const points = [
      { x: -5, y: -5 },
      { x: 5, y: -5 },
      { x: 5, y: 5 },
      { x: -5, y: 5 }
    ]
    const doubled = resizeCustomPolygonGeometry(points, 20, 20)
    expect(doubled.points).toEqual([
      { x: -10, y: -10 },
      { x: 10, y: -10 },
      { x: 10, y: 10 },
      { x: -10, y: 10 }
    ])
    expect(doubled.areaM2).toBe(400)

    const stretched = resizeCustomPolygonGeometry(points, 20, 10)
    expect(stretched.areaM2).toBe(200)
  })

  it('preserves previous capacity when it fits under the new derived capacity', () => {
    expect(preservedCapacityOnResize(50, 400)).toBe(50)
    expect(preservedCapacityOnResize(400, 100)).toBe(100)
    expect(preservedCapacityOnResize(0, 100)).toBe(0)
    expect(preservedCapacityOnResize(50, 0)).toBe(0)
    expect(preservedCapacityOnResize(Number.NaN, 100)).toBe(0)
  })
})
