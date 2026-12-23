import { capacityFromArea } from '../domain/capacity'
import { defaultRadiusMeters } from '../domain/radius'
import type {
  CoverageZone,
  Group,
  ID,
  MapNode,
  Point2D,
  ProjectSettings,
  Shelter,
  ShelterType
} from '../domain/types'
import { polygonArea, polygonCentroid } from './footprint'
import { nearestAlertAncestor } from './nearestAlert'

const ERROR_MISSING_DEFAULT_AREA = 'placement.missingDefaultAreaM2'
const DEFAULT_GROUP_PREFIX = 'קבוצה'
const DEFAULT_ZONE_PREFIX = 'אזור'

export interface CreateShelterAtInput {
  typeId: ID
  type: ShelterType
  at: Point2D
  mapNodeId: ID
  mapNodes: readonly MapNode[]
  label?: string
  settings: Pick<ProjectSettings, 'walkSpeedMps' | 'safetyFactor' | 'fallbackAlertSeconds'>
}

export interface CreateGroupAtInput {
  at: Point2D
  mapNodeId: ID
  nextNumber: number
  labelPrefix?: string
}

export interface CreateZoneInput {
  name: string
  mapNodeId: ID
  polygon: Point2D[]
}

export interface CreateCustomPolygonShelterInput {
  type: ShelterType
  points: readonly Point2D[]
  mapNodeId: ID
  capacityPeople: number
  mapNodes: readonly MapNode[]
  settings: Pick<ProjectSettings, 'walkSpeedMps' | 'safetyFactor' | 'fallbackAlertSeconds'>
  label: string
}

function resolvePlacementArea(type: ShelterType): number {
  if (type.defaultAreaM2 !== undefined) return type.defaultAreaM2
  if (type.footprint.kind === 'rect') {
    return type.footprint.widthM * type.footprint.heightM
  }
  throw new RangeError(ERROR_MISSING_DEFAULT_AREA)
}

export function createShelterAt(input: CreateShelterAtInput): Shelter {
  const areaM2 = resolvePlacementArea(input.type)
  const capacityPeople = capacityFromArea(areaM2, input.type.m2PerPerson)
  const alertSeconds =
    nearestAlertAncestor(input.mapNodeId, input.mapNodes)?.defaultAlertSeconds ??
    input.settings.fallbackAlertSeconds
  const radiusMeters = defaultRadiusMeters(
    alertSeconds,
    input.settings.walkSpeedMps,
    input.settings.safetyFactor
  )
  const now = new Date().toISOString()

  return {
    id: crypto.randomUUID(),
    typeId: input.typeId,
    mapNodeId: input.mapNodeId,
    // Shelter.position is the CENTER of the footprint in the node's local meter frame.
    position: { x: input.at.x, y: input.at.y },
    capacitySource: 'area',
    areaM2,
    capacityPeople,
    alertSeconds,
    alertSource: 'mapDefault',
    radiusMeters,
    radiusIsOverride: false,
    label: input.label ?? input.type.name,
    createdAt: now,
    updatedAt: now
  }
}

export function createGroupAt(input: CreateGroupAtInput): Group {
  const now = new Date().toISOString()
  const prefix = input.labelPrefix ?? DEFAULT_GROUP_PREFIX

  return {
    id: crypto.randomUUID(),
    label: `${prefix} ${input.nextNumber}`,
    headcount: 1,
    location: {
      mapNodeId: input.mapNodeId,
      position: { x: input.at.x, y: input.at.y }
    },
    createdAt: now,
    updatedAt: now
  }
}

export function createZone(input: CreateZoneInput): CoverageZone {
  return {
    id: crypto.randomUUID(),
    mapNodeId: input.mapNodeId,
    name: input.name,
    polygon: input.polygon.map((point) => ({ x: point.x, y: point.y }))
  }
}

export function createCustomPolygonShelter(input: CreateCustomPolygonShelterInput): Shelter {
  const areaM2 = polygonArea(input.points)
  if (!(areaM2 > 0)) {
    throw new RangeError('placement.invalidPolygon')
  }
  const derivedCapacity = capacityFromArea(areaM2, input.type.m2PerPerson)
  if (
    !Number.isInteger(input.capacityPeople) ||
    input.capacityPeople < 1 ||
    input.capacityPeople > derivedCapacity
  ) {
    throw new RangeError('placement.invalidCapacity')
  }
  const centroid = polygonCentroid(input.points)
  const localPoints = input.points.map((point) => ({
    x: point.x - centroid.x,
    y: point.y - centroid.y
  }))
  const alertSeconds =
    nearestAlertAncestor(input.mapNodeId, input.mapNodes)?.defaultAlertSeconds ??
    input.settings.fallbackAlertSeconds
  const radiusMeters = defaultRadiusMeters(
    alertSeconds,
    input.settings.walkSpeedMps,
    input.settings.safetyFactor
  )
  const now = new Date().toISOString()

  return {
    id: crypto.randomUUID(),
    typeId: input.type.id,
    mapNodeId: input.mapNodeId,
    position: { x: centroid.x, y: centroid.y },
    customFootprint: { kind: 'polygon', points: localPoints },
    capacitySource: 'area',
    areaM2,
    capacityPeople: input.capacityPeople,
    alertSeconds,
    alertSource: 'mapDefault',
    radiusMeters,
    radiusIsOverride: false,
    label: input.label,
    createdAt: now,
    updatedAt: now
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Smallest positive integer n such that `${prefix} ${n}` is not used by any
 * existing label. Search is global over the provided labels; gap-filling, so
 * a label change frees its number.
 */
export function nextFreeNumber(
  prefix: string,
  existingLabels: Iterable<string | undefined>
): number {
  const labels = new Set<string>()
  for (const label of existingLabels) {
    if (typeof label === 'string') labels.add(label)
  }

  const pattern = new RegExp(`^${escapeRegex(prefix)} ([1-9]\\d*)$`)
  const used = new Set<number>()
  for (const label of labels) {
    const match = pattern.exec(label)
    if (match !== null) used.add(Number(match[1]))
  }

  let next = 1
  while (used.has(next) || labels.has(`${prefix} ${next}`)) next += 1
  return next
}

export function nextShelterNumber(shelters: readonly Shelter[], typeName: string): number {
  return nextFreeNumber(
    typeName,
    shelters.map((shelter) => shelter.label)
  )
}

export function nextGroupNumber(
  groups: readonly Group[],
  prefix: string = DEFAULT_GROUP_PREFIX
): number {
  return nextFreeNumber(
    prefix,
    groups.map((group) => group.label)
  )
}

export function nextZoneNumber(
  zones: readonly CoverageZone[],
  prefix: string = DEFAULT_ZONE_PREFIX
): number {
  return nextFreeNumber(
    prefix,
    zones.map((zone) => zone.name)
  )
}
