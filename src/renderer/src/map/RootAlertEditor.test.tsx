import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { MapNode } from '../../../shared/domain/types'
import { he } from '../i18n/he'

const state = vi.hoisted(() => ({ appMode: 'edit' as 'edit' | 'use' }))

vi.mock('../stores/mapStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../stores/mapStore')>()
  const useMapStore = (selector: (store: { appMode: 'edit' | 'use' }) => unknown): unknown =>
    selector(state)
  return {
    ...actual,
    useMapStore: useMapStore as unknown as typeof actual.useMapStore
  }
})

import { shouldShowDefaultAlertEditor } from './alertEditorVisibility'
import { RootAlertEditor } from './RootAlertEditor'

const SRC = 'maps/00000000-0000-0000-0000-000000000000.png'
const PACK_ID = '123e4567-e89b-12d3-a456-426614174000'
const BOUNDS = { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }

function imageNode(id: string, parentId: string | null, depth: number): MapNode {
  return {
    id,
    parentId,
    name: id,
    kind: depth === 0 ? 'place' : depth === 1 ? 'area' : 'building',
    depth,
    image: { src: SRC, widthPx: 100, heightPx: 100 },
    calibration: { pixelsPerMeter: 10 }
  }
}

function vectorNode(id: string, parentId: string | null, depth: number): MapNode {
  return {
    id,
    parentId,
    name: id,
    kind: depth === 0 ? 'place' : depth === 1 ? 'area' : 'building',
    depth,
    vector: { packId: PACK_ID, bounds: BOUNDS }
  }
}

function render(node: MapNode): string {
  return renderToStaticMarkup(<RootAlertEditor node={node} fallbackAlertSeconds={60} />)
}

describe('default alert editor visibility (S0)', () => {
  it('shows the editor on an image root', () => {
    state.appMode = 'edit'
    const node = imageNode('root', null, 0)
    expect(shouldShowDefaultAlertEditor(node)).toBe(true)
    expect(render(node)).toContain(he.map.rootAlert.label)
  })

  it('hides the editor on a vector root', () => {
    state.appMode = 'edit'
    const node = vectorNode('root', null, 0)
    expect(shouldShowDefaultAlertEditor(node)).toBe(false)
    expect(render(node)).not.toContain(he.map.rootAlert.label)
  })

  it('shows the editor on vector depth 1 and depth 2 nodes', () => {
    state.appMode = 'edit'
    const area = vectorNode('area', 'root', 1)
    const building = vectorNode('building', 'area', 2)
    expect(shouldShowDefaultAlertEditor(area)).toBe(true)
    expect(shouldShowDefaultAlertEditor(building)).toBe(true)
    expect(render(area)).toContain(he.map.rootAlert.label)
    expect(render(building)).toContain(he.map.rootAlert.label)
  })

  it('keeps the editor hidden on image depth 1+ nodes', () => {
    state.appMode = 'edit'
    const area = imageNode('area', 'root', 1)
    const building = imageNode('building', 'area', 2)
    expect(shouldShowDefaultAlertEditor(area)).toBe(false)
    expect(shouldShowDefaultAlertEditor(building)).toBe(false)
    expect(render(area)).not.toContain(he.map.rootAlert.label)
  })

  it('still hides the editor in use mode', () => {
    state.appMode = 'use'
    expect(render(imageNode('root', null, 0))).not.toContain(he.map.rootAlert.label)
    expect(render(vectorNode('area', 'root', 1))).not.toContain(he.map.rootAlert.label)
    state.appMode = 'edit'
  })
})
