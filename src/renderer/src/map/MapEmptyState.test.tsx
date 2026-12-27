import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { createEmptyProject } from '../../../shared/data/createEmptyProject'
import { he } from '../i18n/he'

const state = vi.hoisted(() => ({
  project: null as ReturnType<typeof createEmptyProject> | null
}))

vi.mock('../stores/mapStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../stores/mapStore')>()
  const useMapStore = (selector: (store: { activeNodeId: string | null }) => unknown): unknown =>
    selector({ activeNodeId: null })
  return {
    ...actual,
    useMapStore: Object.assign(useMapStore, {
      getState: () => ({ clearViewportCache: () => {}, setActiveNode: () => {} })
    }) as unknown as typeof actual.useMapStore
  }
})

vi.mock('../stores/projectStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../stores/projectStore')>()
  const useProjectStore = (
    selector: (store: { project: typeof state.project }) => unknown
  ): unknown => selector({ project: state.project })
  return {
    ...actual,
    useProjectStore: Object.assign(useProjectStore, {
      getState: () => ({ replaceProject: () => {} })
    }) as unknown as typeof actual.useProjectStore
  }
})

vi.mock('../dialogs/CreateVectorMapDialog', () => ({
  CreateVectorMapDialog: () => null
}))

import { MapEmptyState } from './MapEmptyState'

describe('MapEmptyState', () => {
  it('offers both vector map creation and root image map creation in Hebrew', () => {
    state.project = createEmptyProject()
    const html = renderToStaticMarkup(<MapEmptyState onOpenAbout={() => {}} />)

    expect(html).toContain(he.map.empty.message)
    expect(html).toContain(he.map.vectorMap.create)
    expect(html).toContain(he.map.empty.createRoot)
    expect(html).toContain(he.about.open)
    expect(html.indexOf(he.map.vectorMap.create)).toBeLessThan(
      html.indexOf(he.map.empty.createRoot)
    )
    expect(html).not.toContain('disabled=""')
  })

  it('disables the creation buttons when the project is not loaded', () => {
    state.project = null
    const html = renderToStaticMarkup(<MapEmptyState onOpenAbout={() => {}} />)
    expect(html.match(/disabled=""/g)?.length).toBe(2)
  })
})
