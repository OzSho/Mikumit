import { isValidImageSrc } from '../../data/imagePath'
import { isValidPackId } from '../../data/vectorPacksTypes'
import type { MapNode } from '../../domain/types'
import { isValidBounds, type VectorBounds } from './geoFrame'

export type MapNodeSourceKind = 'image' | 'vector'

export interface MapNodeSourceValidation {
  ok: boolean
  source: MapNodeSourceKind | null
  errors: string[]
}

export interface VectorNodeData {
  packId: string
  bounds: VectorBounds
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function readVectorNodeData(value: unknown): VectorNodeData | null {
  if (!isPlainObject(value)) return null
  const packId = value.packId
  const bounds = value.bounds
  if (typeof packId !== 'string' || !isValidPackId(packId)) return null
  if (!isValidBounds(bounds)) return null
  return { packId, bounds }
}

export function isVectorMapNode(
  node: MapNode | null | undefined
): node is MapNode & { vector: VectorNodeData } {
  return node !== null && node !== undefined && readVectorNodeData(node.vector) !== null
}

export function isVectorSourceValid(value: unknown): boolean {
  return readVectorNodeData(value) !== null
}

function isFinitePositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isImageSourceValid(value: unknown): boolean {
  if (!isPlainObject(value)) return false
  const image = value.image
  const calibration = value.calibration
  if (!isPlainObject(image) || !isPlainObject(calibration)) return false
  const src = image.src
  if (typeof src !== 'string' || !isValidImageSrc(src)) return false
  if (!isFinitePositive(image.widthPx) || !isFinitePositive(image.heightPx)) return false
  const pixelsPerMeter = calibration.pixelsPerMeter
  if (
    typeof pixelsPerMeter !== 'number' ||
    !Number.isFinite(pixelsPerMeter) ||
    pixelsPerMeter < 0
  ) {
    return false
  }
  return true
}

/**
 * Validates the source of one MapNode: exactly one of
 * (image + calibration) OR vector (UUID packId + valid bounds).
 */
export function validateMapNodeSource(value: unknown): MapNodeSourceValidation {
  if (!isPlainObject(value)) {
    return { ok: false, source: null, errors: ['mapNode.notObject'] }
  }
  const imageFieldsPresent = value.image !== undefined || value.calibration !== undefined
  const vectorFieldsPresent = value.vector !== undefined
  const errors: string[] = []

  if (!imageFieldsPresent && !vectorFieldsPresent) {
    return { ok: false, source: null, errors: ['mapNode.missingSource'] }
  }
  if (imageFieldsPresent && vectorFieldsPresent) {
    errors.push('mapNode.multipleSources')
    return { ok: false, source: null, errors }
  }
  if (vectorFieldsPresent) {
    if (!isVectorSourceValid(value.vector)) {
      return { ok: false, source: null, errors: ['mapNode.invalidVector'] }
    }
    return { ok: true, source: 'vector', errors: [] }
  }
  if (!isImageSourceValid(value)) {
    if (isPlainObject(value.image)) {
      const src = value.image.src
      if (typeof src === 'string' && isValidImageSrc(src)) {
        return { ok: false, source: null, errors: ['mapNode.invalidImageCalibration'] }
      }
    }
    return { ok: false, source: null, errors: ['mapNode.invalidImage'] }
  }
  return { ok: true, source: 'image', errors: [] }
}

export interface InvalidMapNodeEntry {
  key: string
  raw: unknown
  id?: string
  name?: string
  reason: string
}

export interface LoadMapNodesResult {
  nodes: MapNode[]
  invalid: InvalidMapNodeEntry[]
}

export function partitionLoadedMapNodes(rawNodes: unknown[]): LoadMapNodesResult {
  const nodes: MapNode[] = []
  const invalid: InvalidMapNodeEntry[] = []
  rawNodes.forEach((raw, index) => {
    const validation = validateMapNodeSource(raw)
    if (validation.ok) {
      nodes.push(raw as MapNode)
      return
    }
    const record = isPlainObject(raw) ? raw : null
    const rawId = record?.id
    const rawName = record?.name
    invalid.push({
      key: `invalid-${index}-${typeof rawId === 'string' ? rawId : 'node'}`,
      raw,
      id: typeof rawId === 'string' && rawId.length > 0 ? rawId : undefined,
      name: typeof rawName === 'string' && rawName.length > 0 ? rawName : undefined,
      reason: validation.errors.join(', ')
    })
  })
  return { nodes, invalid }
}
