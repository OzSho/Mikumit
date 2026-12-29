import { describe, expect, it } from 'vitest'
import type { MapNode } from '../domain/types'
import {
  isCalibratedMapNode,
  isDescendantOrSelf,
  positionForAggregation,
  positionInFrame
} from './aggregation'

const SRC = 'maps/00000000-0000-0000-0000-000000000000.png'

function node(
  id: string,
  parentId: string | null,
  depth: number,
  overrides: Partial<MapNode> = {}
): MapNode {
  return {
    id,
    parentId,
    name: id,
    kind: depth === 0 ? 'place' : depth === 1 ? 'area' : depth === 2 ? 'building' : 'custom',
    depth,
    image: { src: SRC, widthPx: 100, heightPx: 100 },
    calibration: { pixelsPerMeter: 10 },
    ...overrides
  }
}

// Tree: root -> area -> building -> detail
//                 \-> area2 (sibling of area)
const root = node('root', null, 0, { defaultAlertSeconds: 60 })
const area = node('area', 'root', 1, { anchorOnParent: { x: 10, y: 20 } })
const building = node('building', 'area', 2, {
  anchorOnParent: { x: 3, y: 4 }
})
const detail = node('detail', 'building', 3, {
  anchorOnParent: { x: 0.5, y: -0.5 }
})
const area2 = node('area2', 'root', 1, { anchorOnParent: { x: 100, y: 200 } })
const nodes: MapNode[] = [root, area, building, detail, area2]

describe('isCalibratedMapNode', () => {
  it('accepts positive finite pixelsPerMeter', () => {
    expect(isCalibratedMapNode(node('a', null, 0))).toBe(true)
    expect(isCalibratedMapNode(node('b', null, 0, { calibration: { pixelsPerMeter: 0.01 } }))).toBe(
      true
    )
  })

  it('rejects non-positive or non-finite pixelsPerMeter', () => {
    for (const pixelsPerMeter of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(isCalibratedMapNode(node('c', null, 0, { calibration: { pixelsPerMeter } }))).toBe(
        false
      )
    }
  })
})

describe('isDescendantOrSelf', () => {
  it('returns true for self and every ancestor', () => {
    expect(isDescendantOrSelf('root', 'root', nodes)).toBe(true)
    expect(isDescendantOrSelf('area', 'area', nodes)).toBe(true)
    expect(isDescendantOrSelf('area', 'root', nodes)).toBe(true)
    expect(isDescendantOrSelf('building', 'root', nodes)).toBe(true)
    expect(isDescendantOrSelf('building', 'area', nodes)).toBe(true)
    expect(isDescendantOrSelf('detail', 'root', nodes)).toBe(true)
    expect(isDescendantOrSelf('detail', 'building', nodes)).toBe(true)
  })

  it('returns false for descendants, siblings, unrelated nodes, and unknowns', () => {
    expect(isDescendantOrSelf('root', 'area', nodes)).toBe(false)
    expect(isDescendantOrSelf('area', 'building', nodes)).toBe(false)
    expect(isDescendantOrSelf('area2', 'area', nodes)).toBe(false)
    expect(isDescendantOrSelf('area', 'area2', nodes)).toBe(false)
    expect(isDescendantOrSelf('missing', 'root', nodes)).toBe(false)
    expect(isDescendantOrSelf('root', 'missing', nodes)).toBe(false)
  })

  it('returns false for broken links and cycles', () => {
    const broken = [node('orphan', 'ghost', 1)]
    expect(isDescendantOrSelf('orphan', 'root', nodes)).toBe(false)
    expect(isDescendantOrSelf('orphan', 'root', broken)).toBe(false)

    const cycleA = node('a', 'b', 1)
    const cycleB = node('b', 'a', 1)
    expect(isDescendantOrSelf('a', 'root', [cycleA, cycleB])).toBe(false)
    expect(isDescendantOrSelf('a', 'b', [cycleA, cycleB])).toBe(true)
  })
})

describe('positionInFrame', () => {
  it('returns a copy of the position for the same node', () => {
    const pos = { x: 1, y: 2 }
    const result = positionInFrame(pos, 'area', 'area', nodes)
    expect(result).toEqual({ x: 1, y: 2 })
    expect(result).not.toBe(pos)
  })

  it('sums anchorOnParent up to the parent, grandparent, and root', () => {
    expect(positionInFrame({ x: 1, y: 1 }, 'area', 'root', nodes)).toEqual({
      x: 11,
      y: 21
    })
    expect(positionInFrame({ x: 1, y: 1 }, 'building', 'root', nodes)).toEqual({
      x: 14,
      y: 25
    })
    expect(positionInFrame({ x: 1, y: 1 }, 'building', 'area', nodes)).toEqual({
      x: 4,
      y: 5
    })
    expect(positionInFrame({ x: 0, y: 0 }, 'detail', 'root', nodes)).toEqual({
      x: 13.5,
      y: 23.5
    })
    expect(positionInFrame({ x: 0, y: 0 }, 'detail', 'building', nodes)).toEqual({
      x: 0.5,
      y: -0.5
    })
  })

  it('returns null for siblings and non-ancestors', () => {
    expect(positionInFrame({ x: 0, y: 0 }, 'area', 'area2', nodes)).toBeNull()
    expect(positionInFrame({ x: 0, y: 0 }, 'area2', 'area', nodes)).toBeNull()
    expect(positionInFrame({ x: 0, y: 0 }, 'root', 'area', nodes)).toBeNull()
  })

  it('returns null when a node has no anchorOnParent', () => {
    const missingAnchor = [node('p', null, 0), node('c', 'p', 1)]
    expect(positionInFrame({ x: 0, y: 0 }, 'c', 'p', missingAnchor)).toBeNull()
  })

  it('returns null for unknown nodes, broken links, and cycles', () => {
    expect(positionInFrame({ x: 0, y: 0 }, 'missing', 'root', nodes)).toBeNull()
    expect(positionInFrame({ x: 0, y: 0 }, 'area', 'missing', nodes)).toBeNull()

    const broken = [root, node('orphan', 'ghost', 1, { anchorOnParent: { x: 1, y: 1 } })]
    expect(positionInFrame({ x: 0, y: 0 }, 'orphan', 'root', broken)).toBeNull()

    const cycleA = node('a', 'b', 1, { anchorOnParent: { x: 1, y: 0 } })
    const cycleB = node('b', 'a', 1, { anchorOnParent: { x: 0, y: 1 } })
    expect(positionInFrame({ x: 0, y: 0 }, 'a', 'root', [cycleA, cycleB])).toBeNull()
  })

  it('does not mutate the input point', () => {
    const pos = { x: 5, y: 6 }
    positionInFrame(pos, 'area', 'root', nodes)
    expect(pos).toEqual({ x: 5, y: 6 })
  })
})

describe('positionForAggregation', () => {
  it('returns a copy for entities on the target node, even an uncalibrated target', () => {
    const uncalibratedRoot = node('root', null, 0, { calibration: { pixelsPerMeter: 0 } })
    const pos = { x: 4, y: 5 }
    const result = positionForAggregation(pos, 'root', 'root', [uncalibratedRoot])
    expect(result).toEqual({ x: 4, y: 5 })
    expect(result).not.toBe(pos)
  })

  it('transforms descendant positions when the chain is calibrated', () => {
    expect(positionForAggregation({ x: 1, y: 1 }, 'detail', 'root', nodes)).toEqual({
      x: 14.5,
      y: 24.5
    })
  })

  it('skips descendant entities when their own node is uncalibrated', () => {
    const uncalibratedArea = node('area', 'root', 1, {
      anchorOnParent: { x: 10, y: 20 },
      calibration: { pixelsPerMeter: 0 }
    })
    const child = node('building', 'area', 2, { anchorOnParent: { x: 1, y: 1 } })
    const list = [root, uncalibratedArea, child]
    expect(positionForAggregation({ x: 0, y: 0 }, 'area', 'root', list)).toBeNull()
    expect(positionForAggregation({ x: 0, y: 0 }, 'building', 'root', list)).toBeNull()
    expect(positionForAggregation({ x: 0, y: 0 }, 'area', 'area', list)).toEqual({
      x: 0,
      y: 0
    })
  })

  it('skips descendant entities when an intermediate node is uncalibrated', () => {
    const uncalibratedArea = node('area', 'root', 1, {
      anchorOnParent: { x: 10, y: 20 },
      calibration: { pixelsPerMeter: -5 }
    })
    const list = [root, uncalibratedArea, building]
    expect(positionForAggregation({ x: 0, y: 0 }, 'building', 'root', list)).toBeNull()
  })

  it('still transforms when only the target is uncalibrated but the chain is calibrated', () => {
    const uncalibratedRoot = node('root', null, 0, { calibration: { pixelsPerMeter: 0 } })
    const calibratedArea = node('area', 'root', 1, { anchorOnParent: { x: 10, y: 20 } })
    expect(
      positionForAggregation({ x: 1, y: 2 }, 'area', 'root', [uncalibratedRoot, calibratedArea])
    ).toEqual({ x: 11, y: 22 })
  })

  it('returns null for missing anchors, missing nodes, siblings, and cycles', () => {
    const missingAnchor = [node('p', null, 0), node('c', 'p', 1)]
    expect(positionForAggregation({ x: 0, y: 0 }, 'c', 'p', missingAnchor)).toBeNull()
    expect(positionForAggregation({ x: 0, y: 0 }, 'area', 'area2', nodes)).toBeNull()
    expect(positionForAggregation({ x: 0, y: 0 }, 'missing', 'root', nodes)).toBeNull()
    expect(positionForAggregation({ x: 0, y: 0 }, 'area', 'missing', nodes)).toBeNull()

    const cycleA = node('a', 'b', 1, { anchorOnParent: { x: 1, y: 0 } })
    const cycleB = node('b', 'a', 1, { anchorOnParent: { x: 0, y: 1 } })
    expect(positionForAggregation({ x: 0, y: 0 }, 'a', 'root', [cycleA, cycleB])).toBeNull()
  })
})

describe('vector map node aggregation frames', () => {
  const PACK_ID = '123e4567-e89b-12d3-a456-426614174000'
  const BOUNDS = { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }
  const vectorRoot: MapNode = {
    id: 'v-root',
    parentId: null,
    name: 'vector root',
    kind: 'place',
    depth: 0,
    vector: { packId: PACK_ID, bounds: BOUNDS }
  }
  const vectorChild: MapNode = {
    id: 'v-child',
    parentId: 'v-root',
    name: 'vector child',
    kind: 'area',
    depth: 1,
    vector: {
      packId: PACK_ID,
      bounds: { north: 32.086, south: 32.084, east: 34.785, west: 34.78 }
    },
    anchorOnParent: { x: 50, y: 60 }
  }
  const imageChild: MapNode = {
    id: 'i-child',
    parentId: 'v-child',
    name: 'image child',
    kind: 'building',
    depth: 2,
    image: { src: SRC, widthPx: 100, heightPx: 100 },
    calibration: { pixelsPerMeter: 10 },
    anchorOnParent: { x: 7, y: 8 }
  }
  const vectorUnderImage: MapNode = {
    id: 'v-under-image',
    parentId: 'root',
    name: 'vector under image',
    kind: 'area',
    depth: 1,
    vector: { packId: PACK_ID, bounds: BOUNDS },
    anchorOnParent: { x: 11, y: 12 }
  }

  it('treats valid vector nodes as metered for aggregation', () => {
    expect(isCalibratedMapNode(vectorRoot)).toBe(true)
    expect(isCalibratedMapNode(vectorChild)).toBe(true)
  })

  it('works for vector -> vector', () => {
    expect(positionInFrame({ x: 1, y: 2 }, 'v-child', 'v-root', [vectorRoot, vectorChild])).toEqual(
      { x: 51, y: 62 }
    )
    expect(
      positionForAggregation({ x: 1, y: 2 }, 'v-child', 'v-root', [vectorRoot, vectorChild])
    ).toEqual({ x: 51, y: 62 })
  })

  it('works for vector -> image chains', () => {
    const nodesWithImage = [root, vectorUnderImage]
    expect(positionInFrame({ x: 1, y: 2 }, 'v-under-image', 'root', nodesWithImage)).toEqual({
      x: 12,
      y: 14
    })
    expect(positionForAggregation({ x: 1, y: 2 }, 'v-under-image', 'root', nodesWithImage)).toEqual(
      { x: 12, y: 14 }
    )
  })

  it('works for image -> vector chains', () => {
    const nodesWithMixed = [vectorRoot, vectorChild, imageChild]
    expect(positionInFrame({ x: 1, y: 2 }, 'i-child', 'v-root', nodesWithMixed)).toEqual({
      x: 58,
      y: 70
    })
    expect(positionForAggregation({ x: 1, y: 2 }, 'i-child', 'v-root', nodesWithMixed)).toEqual({
      x: 58,
      y: 70
    })
  })
})
