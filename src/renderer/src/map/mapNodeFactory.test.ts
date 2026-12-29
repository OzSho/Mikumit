import { describe, expect, it } from 'vitest'
import type { MapNode } from '../../../shared/domain/types'
import {
  createChildMapNode,
  createChildVectorMapNode,
  createRootMapNode,
  createRootVectorMapNode,
  defaultNodeNameForDepth,
  defaultVectorNodeName
} from './mapNodeFactory'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

function parentNode(depth: number): MapNode {
  const kinds = ['place', 'area', 'building', 'custom'] as const
  return {
    id: `parent-${depth}`,
    parentId: depth === 0 ? null : `parent-${depth - 1}`,
    name: 'parent',
    kind: kinds[depth],
    depth,
    image: {
      src: 'maps/00000000-0000-0000-0000-000000000000.png',
      widthPx: 100,
      heightPx: 100
    },
    calibration: { pixelsPerMeter: 10 }
  }
}

describe('defaultNodeNameForDepth', () => {
  it('uses the approved Hebrew defaults for each depth', () => {
    expect(defaultNodeNameForDepth(0)).toBe('מפה ראשית')
    expect(defaultNodeNameForDepth(1)).toBe('אזור')
    expect(defaultNodeNameForDepth(2)).toBe('בניין')
    expect(defaultNodeNameForDepth(3)).toBe('פירוט')
  })
})

describe('createRootMapNode', () => {
  it('creates a depth-0 place node with uncalibrated image and defaultAlertSeconds', () => {
    const node = createRootMapNode({
      name: 'מפה ראשית',
      src: 'maps/123e4567-e89b-12d3-a456-426614174000.png',
      widthPx: 800,
      heightPx: 600,
      defaultAlertSeconds: 60
    })

    expect(node.id).toMatch(UUID_PATTERN)
    expect(node.parentId).toBeNull()
    expect(node.kind).toBe('place')
    expect(node.depth).toBe(0)
    expect(node.image).toEqual({
      src: 'maps/123e4567-e89b-12d3-a456-426614174000.png',
      widthPx: 800,
      heightPx: 600
    })
    expect(node.calibration).toEqual({ pixelsPerMeter: 0 })
    expect(node.defaultAlertSeconds).toBe(60)
    expect(node.anchorOnParent).toBeUndefined()
  })
})

describe('createChildMapNode', () => {
  it('creates a child with depth+1 kind, fresh zero calibration, anchor, and no alert override', () => {
    const parent = parentNode(1)
    const child = createChildMapNode({
      parent,
      name: 'בניין',
      src: 'maps/123e4567-e89b-12d3-a456-426614174000.jpg',
      widthPx: 400,
      heightPx: 300,
      anchorOnParent: { x: 12.5, y: 8 }
    })

    expect(child.id).toMatch(UUID_PATTERN)
    expect(child.id).not.toBe(parent.id)
    expect(child.parentId).toBe(parent.id)
    expect(child.kind).toBe('building')
    expect(child.depth).toBe(2)
    expect(child.calibration).toEqual({ pixelsPerMeter: 0 })
    expect(child.anchorOnParent).toEqual({ x: 12.5, y: 8 })
    expect(child.defaultAlertSeconds).toBeUndefined()
  })

  it('allows depth 3 children from depth 2', () => {
    const child = createChildMapNode({
      parent: parentNode(2),
      name: 'פירוט',
      src: 'maps/123e4567-e89b-12d3-a456-426614174000.png',
      widthPx: 10,
      heightPx: 10,
      anchorOnParent: { x: 0, y: 0 }
    })
    expect(child.kind).toBe('custom')
    expect(child.depth).toBe(3)
  })

  it('throws when attempting a child below depth 3', () => {
    expect(() =>
      createChildMapNode({
        parent: parentNode(3),
        name: 'too deep',
        src: 'maps/123e4567-e89b-12d3-a456-426614174000.png',
        widthPx: 10,
        heightPx: 10,
        anchorOnParent: { x: 0, y: 0 }
      })
    ).toThrow(/map\.invalidDepth/)
  })

  it('rejects non-finite anchors', () => {
    expect(() =>
      createChildMapNode({
        parent: parentNode(0),
        name: 'bad',
        src: 'maps/123e4567-e89b-12d3-a456-426614174000.png',
        widthPx: 10,
        heightPx: 10,
        anchorOnParent: { x: Number.NaN, y: 0 }
      })
    ).toThrow(/map\.invalidAnchor/)
  })
})

const PACK_ID = '123e4567-e89b-12d3-a456-426614174000'
const BOUNDS = { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }

describe('vector map node factories and names', () => {
  it('creates a root vector node without image or calibration', () => {
    const node = createRootVectorMapNode({
      name: 'מפה וקטורית 1',
      packId: PACK_ID,
      bounds: BOUNDS,
      defaultAlertSeconds: 60
    })
    expect(node.id).toMatch(UUID_PATTERN)
    expect(node.kind).toBe('place')
    expect(node.depth).toBe(0)
    expect(node.parentId).toBeNull()
    expect(node.vector).toEqual({ packId: PACK_ID, bounds: BOUNDS })
    expect(node.image).toBeUndefined()
    expect(node.calibration).toBeUndefined()
    expect(node.defaultAlertSeconds).toBe(60)
  })

  it('creates a vector child with inherited pack, bounds, and anchor', () => {
    const parent = createRootVectorMapNode({
      name: 'parent',
      packId: PACK_ID,
      bounds: BOUNDS,
      defaultAlertSeconds: 60
    })
    const childBounds = { north: 32.085, south: 32.082, east: 34.785, west: 34.78 }
    const child = createChildVectorMapNode({
      parent,
      name: 'אזור 1',
      packId: PACK_ID,
      bounds: childBounds,
      anchorOnParent: { x: 100, y: 200 }
    })
    expect(child.parentId).toBe(parent.id)
    expect(child.kind).toBe('area')
    expect(child.depth).toBe(1)
    expect(child.vector).toEqual({ packId: PACK_ID, bounds: childBounds })
    expect(child.anchorOnParent).toEqual({ x: 100, y: 200 })
    expect(child.image).toBeUndefined()
    expect(child.calibration).toBeUndefined()
  })

  it('gap-fills vector default names by depth', () => {
    const nodes: MapNode[] = [
      {
        ...createRootVectorMapNode({
          name: 'מפה וקטורית 1',
          packId: PACK_ID,
          bounds: BOUNDS,
          defaultAlertSeconds: 60
        })
      },
      {
        ...createRootVectorMapNode({
          name: 'מפה וקטורית 3',
          packId: PACK_ID,
          bounds: BOUNDS,
          defaultAlertSeconds: 60
        })
      }
    ]
    expect(defaultVectorNodeName(0, nodes)).toBe('מפה וקטורית 2')
    expect(defaultVectorNodeName(1, [{ ...nodes[0], name: 'אזור 1' }])).toBe('אזור 2')
    expect(defaultVectorNodeName(2, [])).toBe('בניין 1')
    expect(defaultVectorNodeName(3, [])).toBe('פירוט 1')
  })

  it('rejects invalid vector input', () => {
    expect(() =>
      createRootVectorMapNode({
        name: 'bad',
        packId: 'bad-pack',
        bounds: BOUNDS,
        defaultAlertSeconds: 60
      })
    ).toThrow(/map\.invalidPackId/)
    expect(() =>
      createRootVectorMapNode({
        name: 'bad',
        packId: PACK_ID,
        bounds: { ...BOUNDS, north: BOUNDS.south },
        defaultAlertSeconds: 60
      })
    ).toThrow(/map\.invalidVectorBounds/)
  })
})
