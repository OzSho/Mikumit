import type { Footprint, ID, Point2D, Shelter, ShelterType } from '../domain/types'
import { effectiveFootprint, footprintAABB } from './footprint'

export interface BBox {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export interface StackCluster {
  centroid: Point2D
  shelterIds: ID[]
}

export const STACK_OVERLAP_THRESHOLD = 0.5

export function bboxOf(footprint: Footprint, rotationDeg = 0): BBox {
  const box = footprintAABB(footprint, rotationDeg)
  return { minX: box.minX, minY: box.minY, maxX: box.maxX, maxY: box.maxY }
}

export function bboxOverlapRatio(a: BBox, b: BBox): number {
  const areaA = bboxArea(a)
  const areaB = bboxArea(b)
  const smaller = Math.min(areaA, areaB)
  if (smaller <= 0) return 0

  const overlapWidth = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX)
  const overlapHeight = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY)
  if (overlapWidth <= 0 || overlapHeight <= 0) return 0

  const ratio = (overlapWidth * overlapHeight) / smaller
  if (!Number.isFinite(ratio) || ratio <= 0) return 0
  return Math.min(1, ratio)
}

function bboxArea(box: BBox): number {
  const width = box.maxX - box.minX
  const height = box.maxY - box.minY
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return 0
  }
  return width * height
}

function translateBBox(box: BBox, offset: Point2D): BBox {
  return {
    minX: box.minX + offset.x,
    minY: box.minY + offset.y,
    maxX: box.maxX + offset.x,
    maxY: box.maxY + offset.y
  }
}

/**
 * Clusters shelters whose footprint bounding boxes overlap by more than
 * STACK_OVERLAP_THRESHOLD (relative to the smaller bbox). Callers pass
 * positions in a common frame (for F3, the active node's frame). Uses
 * union-find so chained overlaps form one transitive stack.
 * Returned clusters include singletons; callers filter length >= 2 for badges.
 */
export function groupStacks(
  shelters: Shelter[],
  typesById: Record<ID, ShelterType>
): StackCluster[] {
  const clusters: StackCluster[] = []
  const entries: Array<{ shelter: Shelter; bbox: BBox }> = []
  for (const shelter of shelters) {
    const type = typesById[shelter.typeId]
    if (type === undefined) continue
    entries.push({
      shelter,
      bbox: translateBBox(
        bboxOf(effectiveFootprint(shelter, type), shelter.rotationDeg ?? 0),
        shelter.position
      )
    })
  }
  if (entries.length === 0) return clusters

  const parent = entries.map((_, index) => index)

  const find = (index: number): number => {
    let root = index
    while (parent[root] !== root) {
      root = parent[root]
    }
    let current = index
    while (parent[current] !== current) {
      const next = parent[current]
      parent[current] = root
      current = next
    }
    return root
  }

  const union = (a: number, b: number): void => {
    const rootA = find(a)
    const rootB = find(b)
    if (rootA === rootB) return
    if (rootA < rootB) {
      parent[rootB] = rootA
    } else {
      parent[rootA] = rootB
    }
  }

  for (let i = 0; i < entries.length; i += 1) {
    for (let j = i + 1; j < entries.length; j += 1) {
      if (bboxOverlapRatio(entries[i].bbox, entries[j].bbox) > STACK_OVERLAP_THRESHOLD) {
        union(i, j)
      }
    }
  }

  const groupsByRoot = new Map<number, number[]>()
  for (let i = 0; i < entries.length; i += 1) {
    const root = find(i)
    const group = groupsByRoot.get(root)
    if (group === undefined) {
      groupsByRoot.set(root, [i])
    } else {
      group.push(i)
    }
  }

  for (const indices of groupsByRoot.values()) {
    let sumX = 0
    let sumY = 0
    const shelterIds: ID[] = []
    for (const index of indices) {
      const shelter = entries[index].shelter
      sumX += shelter.position.x
      sumY += shelter.position.y
      shelterIds.push(shelter.id)
    }
    clusters.push({
      centroid: { x: sumX / indices.length, y: sumY / indices.length },
      shelterIds
    })
  }

  return clusters
}
