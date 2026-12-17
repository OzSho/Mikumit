import { describe, expect, it } from 'vitest'
import type { MapNode } from '../../../shared/domain/types'
import { createChildMapNode, createRootMapNode, defaultNodeNameForDepth } from './mapNodeFactory'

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
