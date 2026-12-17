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
}): string {
  return renderToStaticMarkup(
    <svg>
      <ChildMarkers
        childNodes={options.nodes}
        viewport={viewport}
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
