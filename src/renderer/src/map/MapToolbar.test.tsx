import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { MapNode } from '../../../shared/domain/types'
import { he } from '../i18n/he'
const mode = vi.hoisted(() => ({ value: 'edit' as 'edit' | 'use' }))

vi.mock('../stores/mapStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../stores/mapStore')>()
  const useMapStore = (
    selector: (state: { appMode: 'edit' | 'use'; setAppMode: (mode: 'edit' | 'use') => void }) => unknown
  ): unknown => selector({ appMode: mode.value, setAppMode: () => {} })
  return {
    ...actual,
    useMapStore: useMapStore as unknown as typeof actual.useMapStore
  }
})

import { MapToolbar } from './MapToolbar'

const node: MapNode = {
  id: 'node-1',
  parentId: null,
  name: 'מפה',
  kind: 'place',
  depth: 0,
  image: {
    src: 'maps/00000000-0000-0000-0000-000000000000.png',
    widthPx: 100,
    heightPx: 100
  },
  calibration: { pixelsPerMeter: 10 }
}

function renderToolbar(): string {
  return renderToStaticMarkup(
    <MapToolbar
      node={node}
      tool={{ kind: 'pan' }}
      onSelectTool={() => {}}
      onFit={() => {}}
    />
  )
}

describe('MapToolbar edit/use mode controls', () => {
  it('shows edit controls and current edit-mode label in edit mode', () => {
    mode.value = 'edit'
    const html = renderToolbar()

    expect(html).not.toContain(he.common.save)
    expect(html).toContain(he.modes.editMode)
    expect(html).toContain(he.common.undo)
    expect(html).toContain(he.common.redo)
    expect(html).toContain(he.map.tools.calibrate)
    expect(html).not.toContain(he.map.tools.placeGroup)
    expect(html).toContain(he.map.tools.drawZone)
    expect(html).not.toContain(he.reports.exportProject)
    expect(html).not.toContain(he.reports.exportProjectFolder)
    expect(html).not.toContain(he.import.menuButton)
  })

  it('hides edit controls in use mode while keeping measure, fit, and current view-mode label', () => {
    mode.value = 'use'
    const html = renderToolbar()

    expect(html).not.toContain(he.common.save)
    expect(html).not.toContain(he.common.undo)
    expect(html).not.toContain(he.common.redo)
    expect(html).not.toContain(he.map.tools.calibrate)
    expect(html).not.toContain(he.map.tools.placeGroup)
    expect(html).not.toContain(he.map.tools.drawZone)
    expect(html).toContain(he.modes.viewMode)
    expect(html).not.toContain(he.modes.editMode)
    expect(html).toContain(he.map.tools.measure)
    expect(html).toContain(he.common.fit)
    expect(html).not.toContain(he.reports.exportProject)
    expect(html).not.toContain(he.reports.exportProjectFolder)
    expect(html).not.toContain(he.import.menuButton)
  })

  it('shows pending-child and child-drag hints when provided', () => {
    mode.value = 'edit'
    const html = renderToStaticMarkup(
      <MapToolbar
        node={node}
        tool={{ kind: 'pan' }}
        onSelectTool={() => {}}
        onFit={() => {}}
        pendingChildHint={he.map.addChild.anchorHint}
        childDragHint={he.map.childDrag.calibrateFirst}
      />
    )

    expect(html).toContain(he.map.addChild.anchorHint)
    expect(html).toContain(he.map.childDrag.calibrateFirst)
  })
})
