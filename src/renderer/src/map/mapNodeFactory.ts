import type { ID, MapNode, Point2D } from '../../../shared/domain/types'
import { DOMAIN_DEFAULTS } from '../../../shared/domain/types'
import { isValidPackId } from '../../../shared/data/vectorPacksTypes'
import { isValidBounds, type VectorBounds } from '../../../shared/map/vector/geoFrame'
import { nextFreeNumber } from '../../../shared/map/placement'
import { isVectorMapNode } from '../../../shared/map/vector/vectorNodes'
import { kindForDepth } from '../../../shared/map/treePaths'
import { he } from '../i18n/he'

export interface NewRootNodeInput {
  name: string
  src: string
  widthPx: number
  heightPx: number
  defaultAlertSeconds: number
}

export interface NewChildNodeInput {
  parent: MapNode
  name: string
  src: string
  widthPx: number
  heightPx: number
  anchorOnParent: Point2D
}

export interface NewRootVectorNodeInput {
  name: string
  packId: string
  bounds: VectorBounds
  /** Optional: vector roots have no default-alert editor (S0). */
  defaultAlertSeconds?: number
}

export interface NewChildVectorNodeInput {
  parent: MapNode
  name: string
  packId: string
  bounds: VectorBounds
  anchorOnParent: Point2D
}

export interface PendingChildPlacement {
  parentId: ID
  depth: number
  src: string
  widthPx: number
  heightPx: number
  name: string
}

export function defaultNodeNameForDepth(depth: number): string {
  switch (depth) {
    case 0:
      return he.map.defaultNames.root
    case 1:
      return he.map.defaultNames.area
    case 2:
      return he.map.defaultNames.building
    default:
      return he.map.defaultNames.detail
  }
}

export function defaultVectorNodeName(depth: number, nodes: readonly MapNode[]): string {
  const prefix = depth === 0 ? he.map.defaultNames.vectorRoot : defaultNodeNameForDepth(depth)
  const number = nextFreeNumber(
    prefix,
    nodes.map((node) => node.name)
  )
  return `${prefix} ${number}`
}

function normalizeBounds(bounds: VectorBounds): VectorBounds {
  if (!isValidBounds(bounds)) throw new RangeError('map.invalidVectorBounds')
  return { north: bounds.north, south: bounds.south, east: bounds.east, west: bounds.west }
}

function normalizePackId(packId: string): string {
  if (!isValidPackId(packId)) throw new RangeError('map.invalidPackId')
  return packId
}

export function createRootMapNode(input: NewRootNodeInput): MapNode {
  return {
    id: crypto.randomUUID(),
    parentId: null,
    name: input.name,
    kind: 'place',
    depth: 0,
    image: {
      src: input.src,
      widthPx: input.widthPx,
      heightPx: input.heightPx
    },
    calibration: { pixelsPerMeter: 0 },
    defaultAlertSeconds: input.defaultAlertSeconds
  }
}

export function createChildMapNode(input: NewChildNodeInput): MapNode {
  const depth = input.parent.depth + 1
  if (depth > DOMAIN_DEFAULTS.maxMapDepth) {
    throw new RangeError('map.invalidDepth')
  }
  if (!Number.isFinite(input.anchorOnParent.x) || !Number.isFinite(input.anchorOnParent.y)) {
    throw new RangeError('map.invalidAnchor')
  }

  return {
    id: crypto.randomUUID(),
    parentId: input.parent.id,
    name: input.name,
    kind: kindForDepth(depth),
    depth,
    image: {
      src: input.src,
      widthPx: input.widthPx,
      heightPx: input.heightPx
    },
    calibration: { pixelsPerMeter: 0 },
    anchorOnParent: {
      x: input.anchorOnParent.x,
      y: input.anchorOnParent.y
    }
  }
}

export function createRootVectorMapNode(input: NewRootVectorNodeInput): MapNode {
  return {
    id: crypto.randomUUID(),
    parentId: null,
    name: input.name,
    kind: 'place',
    depth: 0,
    vector: {
      packId: normalizePackId(input.packId),
      bounds: normalizeBounds(input.bounds)
    },
    ...(input.defaultAlertSeconds !== undefined
      ? { defaultAlertSeconds: input.defaultAlertSeconds }
      : {})
  }
}

export function createChildVectorMapNode(input: NewChildVectorNodeInput): MapNode {
  const depth = input.parent.depth + 1
  if (depth > DOMAIN_DEFAULTS.maxMapDepth) {
    throw new RangeError('map.invalidDepth')
  }
  if (!isVectorMapNode(input.parent)) {
    throw new RangeError('map.parentNotVector')
  }
  if (!Number.isFinite(input.anchorOnParent.x) || !Number.isFinite(input.anchorOnParent.y)) {
    throw new RangeError('map.invalidAnchor')
  }

  return {
    id: crypto.randomUUID(),
    parentId: input.parent.id,
    name: input.name,
    kind: kindForDepth(depth),
    depth,
    vector: {
      packId: normalizePackId(input.packId),
      bounds: normalizeBounds(input.bounds)
    },
    anchorOnParent: {
      x: input.anchorOnParent.x,
      y: input.anchorOnParent.y
    }
  }
}
