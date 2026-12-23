import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import { defaultRadiusMeters } from '../domain/radius'
import type { MapNode, ProjectData, Shelter } from '../domain/types'
import { applyAlertCascade } from './alertCascade'

const now = '2026-01-01T00:00:00.000Z'
const later = '2026-01-02T00:00:00.000Z'
const PACK_ID = '123e4567-e89b-12d3-a456-426614174000'
const BOUNDS = { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }

function node(
  id: string,
  parentId: string | null,
  depth: number,
  alert?: number,
  kind: 'vector' | 'image' = 'vector'
): MapNode {
  const kinds = ['place', 'area', 'building', 'custom'] as const
  const base = {
    id,
    parentId,
    name: id,
    kind: kinds[depth],
    depth
  }
  if (kind === 'vector') {
    return {
      ...base,
      vector: { packId: PACK_ID, bounds: BOUNDS },
      ...(alert !== undefined ? { defaultAlertSeconds: alert } : {})
    }
  }
  return {
    ...base,
    image: {
      src: 'maps/00000000-0000-0000-0000-000000000000.png',
      widthPx: 100,
      heightPx: 100
    },
    calibration: { pixelsPerMeter: 10 },
    ...(alert !== undefined ? { defaultAlertSeconds: alert } : {})
  }
}

function shelter(
  id: string,
  mapNodeId: string,
  alertSeconds: number,
  overrides: Partial<Shelter> = {}
): Shelter {
  return {
    id,
    typeId: 'rehavam',
    mapNodeId,
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople: 4,
    alertSeconds,
    alertSource: 'mapDefault',
    radiusMeters: defaultRadiusMeters(alertSeconds, 1.3, 0.8),
    radiusIsOverride: false,
    createdAt: now,
    updatedAt: now,
    ...overrides
  }
}

function vectorFixture(): ProjectData {
  const project = createEmptyProject()
  project.mapNodes = [
    node('root', null, 0),
    node('areaA', 'root', 1, 90),
    node('buildingA', 'areaA', 2, 60),
    node('areaB', 'root', 1)
  ]
  project.shelters = [
    shelter('area-shelter', 'areaA', 90),
    shelter('building-shelter', 'buildingA', 60),
    shelter('areaB-shelter', 'areaB', 60),
    shelter('manual', 'areaA', 30, {
      alertSource: 'manual',
      radiusMeters: defaultRadiusMeters(30, 1.3, 0.8)
    })
  ]
  return project
}

describe('applyAlertCascade hierarchy', () => {
  it('updates area shelters to the new area default but leaves nested building shelters alone', () => {
    const project = vectorFixture()
    const buildingBefore = project.shelters.find((entry) => entry.id === 'building-shelter')
    const result = applyAlertCascade(project, 'areaA', 100, later)

    expect(result.mapNodes.find((entry) => entry.id === 'areaA')?.defaultAlertSeconds).toBe(100)
    const areaShelter = result.shelters.find((entry) => entry.id === 'area-shelter')
    expect(areaShelter?.alertSeconds).toBe(100)
    expect(areaShelter?.radiusMeters).toBeCloseTo(104, 10)
    expect(areaShelter?.updatedAt).toBe(later)
    expect(result.shelters.find((entry) => entry.id === 'building-shelter')).toBe(buildingBefore)
  })

  it('updates building shelters when the building default changes', () => {
    const project = vectorFixture()
    const result = applyAlertCascade(project, 'buildingA', 70, later)

    expect(result.mapNodes.find((entry) => entry.id === 'buildingA')?.defaultAlertSeconds).toBe(70)
    const buildingShelter = result.shelters.find((entry) => entry.id === 'building-shelter')
    expect(buildingShelter?.alertSeconds).toBe(70)
    expect(buildingShelter?.radiusMeters).toBeCloseTo(72.8, 10)
    expect(result.shelters.find((entry) => entry.id === 'area-shelter')?.alertSeconds).toBe(90)
  })

  it('never updates manual-alert shelters on an area cascade', () => {
    const project = vectorFixture()
    const manualBefore = project.shelters.find((entry) => entry.id === 'manual')
    const result = applyAlertCascade(project, 'areaA', 100, later)

    expect(result.shelters.find((entry) => entry.id === 'manual')).toBe(manualBefore)
  })

  it('applies a new area default to shelters that previously inherited the fallback', () => {
    const project = vectorFixture()
    const result = applyAlertCascade(project, 'areaB', 80, later)

    const areaBShelter = result.shelters.find((entry) => entry.id === 'areaB-shelter')
    expect(areaBShelter?.alertSeconds).toBe(80)
    expect(areaBShelter?.radiusMeters).toBeCloseTo(83.2, 10)
  })

  it('clears an area default and falls back to settings.fallbackAlertSeconds when no ancestor has one', () => {
    const project = vectorFixture()
    const result = applyAlertCascade(project, 'areaA', undefined, later)

    expect(
      result.mapNodes.find((entry) => entry.id === 'areaA')?.defaultAlertSeconds
    ).toBeUndefined()
    const areaShelter = result.shelters.find((entry) => entry.id === 'area-shelter')
    expect(areaShelter?.alertSeconds).toBe(60)
    expect(areaShelter?.radiusMeters).toBeCloseTo(62.4, 10)
  })

  it('clears an area default and falls back to the nearest ancestor default', () => {
    const project = createEmptyProject()
    project.mapNodes = [
      node('root', null, 0, 90),
      node('areaA', 'root', 1, 100),
      node('areaC', 'root', 1, 80)
    ]
    project.shelters = [shelter('on-areaA', 'areaA', 100), shelter('on-areaC', 'areaC', 80)]

    const result = applyAlertCascade(project, 'areaA', undefined, later)

    const onAreaA = result.shelters.find((entry) => entry.id === 'on-areaA')
    expect(onAreaA?.alertSeconds).toBe(90)
    expect(onAreaA?.radiusMeters).toBeCloseTo(93.6, 10)
    expect(result.shelters.find((entry) => entry.id === 'on-areaC')?.alertSeconds).toBe(80)
  })

  it('keeps image root behavior for all mapDefault shelters in the subtree', () => {
    const project = createEmptyProject()
    project.mapNodes = [
      node('img-root', null, 0, 90, 'image'),
      node('img-area', 'img-root', 1, undefined, 'image')
    ]
    project.shelters = [
      shelter('root-shelter', 'img-root', 90),
      shelter('area-shelter', 'img-area', 90)
    ]

    const result = applyAlertCascade(project, 'img-root', 120, later)

    expect(result.shelters.find((entry) => entry.id === 'root-shelter')?.alertSeconds).toBe(120)
    expect(result.shelters.find((entry) => entry.id === 'area-shelter')?.alertSeconds).toBe(120)
  })
})
