import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { createEmptyProject } from '../../../shared/data/createEmptyProject'
import type { MapNode } from '../../../shared/domain/types'
import { he } from '../i18n/he'

const state = vi.hoisted(() => ({
  appMode: 'edit' as 'edit' | 'use',
  collapsedNodeIds: {} as Record<string, true>,
  toggleNodeCollapsed: () => {},
  invalidMapNodes: [] as Array<{
    key: string
    raw: unknown
    id?: string
    name?: string
    reason: string
  }>,
  removeInvalidMapNode: () => {}
}))

vi.mock('../stores/mapStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../stores/mapStore')>()
  const useMapStore = (
    selector: (store: {
      appMode: 'edit' | 'use'
      collapsedNodeIds: Record<string, true>
      toggleNodeCollapsed: (nodeId: string) => void
    }) => unknown
  ): unknown => selector(state)
  return {
    ...actual,
    useMapStore: useMapStore as unknown as typeof actual.useMapStore
  }
})

import { TreePanel } from './TreePanel'

vi.mock('../stores/projectStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../stores/projectStore')>()
  const useProjectStore = (
    selector: (store: {
      invalidMapNodes: typeof state.invalidMapNodes
      removeInvalidMapNode: (key: string) => void
    }) => unknown
  ): unknown => selector(state)
  return {
    ...actual,
    useProjectStore: useProjectStore as unknown as typeof actual.useProjectStore
  }
})

const SRC = 'maps/00000000-0000-0000-0000-000000000000.png'

function node(id: string, parentId: string | null, depth: number, name: string): MapNode {
  return {
    id,
    parentId,
    name,
    kind: depth === 0 ? 'place' : 'area',
    depth,
    image: { src: SRC, widthPx: 100, heightPx: 100 },
    calibration: { pixelsPerMeter: 10 }
  }
}

function renderTree(): string {
  const project = createEmptyProject()
  project.mapNodes = [
    node('root-a', null, 0, 'מפה ראשונה'),
    node('child-a', 'root-a', 1, 'תת מפה ראשונה'),
    node('root-b', null, 0, 'מפה שנייה')
  ]
  return renderToStaticMarkup(
    <TreePanel project={project} activeNodeId="root-a" onNavigate={() => {}} />
  )
}

describe('TreePanel multiple roots and collapse', () => {
  it('renders all roots at top level with their subtrees', () => {
    state.appMode = 'edit'
    state.collapsedNodeIds = {}
    const html = renderTree()

    expect(html).toContain('מפה ראשונה')
    expect(html).toContain('תת מפה ראשונה')
    expect(html).toContain('מפה שנייה')
    expect(html).toContain(`aria-expanded="true"`)
  })

  it('hides a collapsed node subtree while keeping the root visible', () => {
    state.appMode = 'edit'
    state.collapsedNodeIds = { 'root-a': true }
    const html = renderTree()

    expect(html).toContain('מפה ראשונה')
    expect(html).not.toContain('תת מפה ראשונה')
    expect(html).toContain('מפה שנייה')
    expect(html).toContain(`aria-expanded="false"`)
  })

  it('no longer renders the old tree edit actions', () => {
    state.appMode = 'edit'
    state.collapsedNodeIds = {}
    const html = renderTree()

    expect(html).not.toContain(he.map.tree.addRoot)
    expect(html).not.toContain(he.map.tree.addChild)
    expect(html).not.toContain(he.map.tree.deleteNode)
  })
})

describe('TreePanel invalid-node remove gating', () => {
  it('shows the invalid-node row and remove button in edit mode', () => {
    state.appMode = 'edit'
    state.collapsedNodeIds = {}
    state.invalidMapNodes = [
      { key: 'invalid-0', raw: {}, name: 'צומת שבור', reason: 'mapNode.invalidVector' }
    ]
    const html = renderTree()

    expect(html).toContain(he.map.invalidNodes.badge)
    expect(html).toContain('צומת שבור')
    expect(html).toContain(he.map.invalidNodes.delete)
    state.invalidMapNodes = []
  })

  it('keeps the invalid-node row visible but hides the remove button in use mode', () => {
    state.appMode = 'use'
    state.collapsedNodeIds = {}
    state.invalidMapNodes = [
      { key: 'invalid-0', raw: {}, name: 'צומת שבור', reason: 'mapNode.invalidVector' }
    ]
    const html = renderTree()

    expect(html).toContain(he.map.invalidNodes.badge)
    expect(html).toContain('צומת שבור')
    expect(html).not.toContain(he.map.invalidNodes.delete)
    state.invalidMapNodes = []
  })
})
