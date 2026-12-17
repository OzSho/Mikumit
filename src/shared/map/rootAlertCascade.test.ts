import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import { defaultRadiusMeters } from '../domain/radius'
import type { MapNode, ProjectData, Shelter } from '../domain/types'
import { applyRootAlertCascade } from './rootAlertCascade'

const now = '2026-01-01T00:00:00.000Z'
const later = '2026-01-02T00:00:00.000Z'

function node(id: string, parentId: string | null, depth: number, alert?: number): MapNode {
  const kinds = ['place', 'area', 'building', 'custom'] as const
  return {
    id,
    parentId,
    name: id,
    kind: kinds[depth],
    depth,
    image: {
      src: 'maps/00000000-0000-0000-0000-000000000000.png',
      widthPx: 100,
      heightPx: 100
    },
    calibration: { pixelsPerMeter: 10 },
    ...(depth === 0 ? { defaultAlertSeconds: alert ?? 90 } : {})
  }
}

function shelter(
  id: string,
  mapNodeId: string,
  overrides: Partial<Shelter> = {}
): Shelter {
  return {
    id,
    typeId: 'rehavam',
    mapNodeId,
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople: 4,
    alertSeconds: 90,
    alertSource: 'mapDefault',
    radiusMeters: defaultRadiusMeters(90, 1.3, 0.8),
    radiusIsOverride: false,
    createdAt: now,
    updatedAt: now,
    ...overrides
  }
}

function fixture(): ProjectData {
  const project = createEmptyProject()
  project.mapNodes = [
    node('root', null, 0, 90),
    node('area', 'root', 1),
    node('other-root', null, 0, 90)
  ]
  project.shelters = [
    shelter('auto', 'area'),
    shelter('manual', 'area', {
      alertSource: 'manual',
      alertSeconds: 60,
      radiusMeters: 62.4
    }),
    shelter('outside', 'other-root'),
    shelter('override-keep', 'area', {
      radiusIsOverride: true,
      radiusMeters: 50
    }),
    shelter('override-clamp', 'area', {
      radiusIsOverride: true,
      radiusMeters: 50
    })
  ]
  return project
}

describe('applyRootAlertCascade', () => {
  it('updates root defaultAlertSeconds and mapDefault shelters under the subtree', () => {
    const project = fixture()
    const result = applyRootAlertCascade(project, 'root', 120, later)

    expect(result).not.toBe(project)
    expect(result.mapNodes.find((entry) => entry.id === 'root')?.defaultAlertSeconds).toBe(120)
    const auto = result.shelters.find((entry) => entry.id === 'auto')
    expect(auto?.alertSeconds).toBe(120)
    expect(auto?.radiusMeters).toBeCloseTo(124.8)
    expect(auto?.radiusIsOverride).toBe(false)
    expect(auto?.updatedAt).toBe(later)
  })

  it('never touches manual-alert shelters', () => {
    const project = fixture()
    const manualBefore = project.shelters.find((entry) => entry.id === 'manual')
    const result = applyRootAlertCascade(project, 'root', 120, later)
    const manualAfter = result.shelters.find((entry) => entry.id === 'manual')

    expect(manualAfter).toBe(manualBefore)
  })

  it('leaves shelters outside the root subtree unchanged', () => {
    const project = fixture()
    const outsideBefore = project.shelters.find((entry) => entry.id === 'outside')
    const result = applyRootAlertCascade(project, 'root', 120, later)
    const outsideAfter = result.shelters.find((entry) => entry.id === 'outside')

    expect(outsideAfter).toBe(outsideBefore)
  })

  it('keeps a smaller radius override when the new default is still larger', () => {
    const project = fixture()
    const result = applyRootAlertCascade(project, 'root', 120, later)
    const kept = result.shelters.find((entry) => entry.id === 'override-keep')

    expect(kept?.alertSeconds).toBe(120)
    expect(kept?.radiusMeters).toBe(50)
    expect(kept?.radiusIsOverride).toBe(true)
  })

  it('clamps an override when the new default becomes smaller and clears the override flag', () => {
    const project = fixture()
    const result = applyRootAlertCascade(project, 'root', 40, later)
    const clamped = result.shelters.find((entry) => entry.id === 'override-clamp')

    expect(clamped?.alertSeconds).toBe(40)
    expect(clamped?.radiusMeters).toBeCloseTo(41.6)
    expect(clamped?.radiusIsOverride).toBe(false)
  })

  it('returns the same project reference when nothing changes', () => {
    const project = fixture()
    const result = applyRootAlertCascade(project, 'root', 90, later)
    expect(result).toBe(project)
  })

  it('returns the same project reference for an unknown root or invalid seconds', () => {
    const project = fixture()
    expect(applyRootAlertCascade(project, 'missing', 120, later)).toBe(project)
    expect(applyRootAlertCascade(project, 'root', 0, later)).toBe(project)
    expect(applyRootAlertCascade(project, 'root', Number.NaN, later)).toBe(project)
  })

  it('scopes each root cascade to its own subtree in a multi-root project', () => {
    const project = fixture()
    const rootShelterBefore = project.shelters.find((entry) => entry.id === 'auto')

    const result = applyRootAlertCascade(project, 'other-root', 30, later)

    expect(result.mapNodes.find((entry) => entry.id === 'other-root')?.defaultAlertSeconds).toBe(30)
    expect(result.mapNodes.find((entry) => entry.id === 'root')?.defaultAlertSeconds).toBe(90)
    expect(result.shelters.find((entry) => entry.id === 'auto')).toBe(rootShelterBefore)
    const outside = result.shelters.find((entry) => entry.id === 'outside')
    expect(outside?.alertSeconds).toBe(30)
    expect(outside?.radiusMeters).toBeCloseTo(31.2)
  })
})
