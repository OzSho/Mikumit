import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { MapNode } from '../../../shared/domain/types'
import { he } from '../i18n/he'
import { ChildMarkers } from './ChildMarkers'

const SRC = 'maps/00000000-0000-0000-0000-000000000000.png'
const viewport = { tx: 0, ty: 0, scale: 10 }

function child(overrides: Partial<MapNode> = {}): MapNode {
  return {
    id: 'child-1',
    parentId: 'parent',
    name: 'תת מפה',
    kind: 'area',
    depth: 1,
    image: { src: SRC, widthPx: 100, heightPx: 100 },
    calibration: { pixelsPerMeter: 10 },
    anchorOnParent: { x: 10, y: 20 },
    ...overrides
  }
}

function renderMarkers(options: {
  nodes: MapNode[]
  dragEnabled?: boolean
  onMoveChildAnchor?: (childId: string, anchor: { x: number; y: number }) => void
  parentVectorBounds?: { north: number; south: number; east: number; west: number } | null
}): string {
  return renderToStaticMarkup(
    <svg>
      <ChildMarkers
        childNodes={options.nodes}
        viewport={viewport}
        parentVectorBounds={options.parentVectorBounds}
        dragEnabled={options.dragEnabled}
        onMoveChildAnchor={options.onMoveChildAnchor}
      />
    </svg>
  )
}

describe('ChildMarkers drag-to-reposition (F6)', () => {
  it('renders a calibrated child thumbnail at its anchor and marks it non-interactive when dragging is disabled', () => {
    const html = renderMarkers({ nodes: [child()], dragEnabled: false })

    expect(html).toContain('x="10"')
    expect(html).toContain('y="20"')
    expect(html).toContain('width="10"')
    expect(html).toContain('height="10"')
    expect(html).not.toContain('data-entity-drag="true"')
    expect(html).toContain('pointer-events="none"')
  })

  it('marks the child marker draggable in edit mode when the parent is calibrated', () => {
    const html = renderMarkers({
      nodes: [child()],
      dragEnabled: true,
      onMoveChildAnchor: () => {}
    })

    expect(html).toContain('data-entity-drag="true"')
    expect(html).not.toContain('pointer-events="none"')
    expect(html).toContain('cursor:move')
  })

  it('renders an uncalibrated child placeholder that is draggable when enabled', () => {
    const html = renderMarkers({
      nodes: [child({ calibration: { pixelsPerMeter: 0 } })],
      dragEnabled: true,
      onMoveChildAnchor: () => {}
    })

    expect(html).toContain(he.map.childUncalibrated)
    expect(html).toContain('x="10"')
    expect(html).toContain('y="20"')
    expect(html).toContain('width="4.4"')
    expect(html).toContain('height="4.4"')
    expect(html).toContain('data-entity-drag="true"')
  })
})


describe('ChildMarkers vector children', () => {
  const parentBounds = { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }
  const vectorChild: MapNode = {
    id: 'vec-child',
    parentId: 'vec-parent',
    name: 'אזור 1',
    kind: 'area',
    depth: 1,
    vector: {
      packId: '123e4567-e89b-12d3-a456-426614174000',
      bounds: { north: 32.088, south: 32.086, east: 34.786, west: 34.784 }
    },
    anchorOnParent: { x: 50, y: 60 }
  }

  it('renders a vector child as a parent-frame rectangle without the uncalibrated label', () => {
    const html = renderMarkers({
      nodes: [vectorChild],
      parentVectorBounds: parentBounds,
      dragEnabled: true,
      onMoveChildAnchor: () => {}
    })
    expect(html).toContain('x="50"')
    expect(html).toContain('y="60"')
    expect(html).toContain('אזור 1')
    expect(html).not.toContain(he.map.childUncalibrated)
    expect(html).toContain('data-entity-drag="true"')
  })
})
