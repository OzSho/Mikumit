import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createEmptyProject } from '../../../shared/data/createEmptyProject'
import type { MapNode, ProjectData } from '../../../shared/domain/types'
import { he } from '../i18n/he'

const state = vi.hoisted(() => ({
  appMode: 'use' as 'edit' | 'use',
  saveNow: vi.fn(async () => null)
}))

vi.mock('../stores/mapStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../stores/mapStore')>()
  const useMapStore = (selector: (store: { appMode: 'edit' | 'use' }) => unknown): unknown =>
    selector(state)
  return {
    ...actual,
    useMapStore: useMapStore as unknown as typeof actual.useMapStore
  }
})

vi.mock('../stores/projectStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../stores/projectStore')>()
  const useProjectStore = (
    selector: (store: { saveNow: typeof state.saveNow }) => unknown
  ): unknown => selector({ saveNow: state.saveNow })
  return {
    ...actual,
    useProjectStore: useProjectStore as unknown as typeof actual.useProjectStore
  }
})

vi.mock('@mui/material/Menu', () => ({
  default: ({ children }: { children?: ReactNode }) => <div>{children}</div>
}))

vi.mock('@mui/material/MenuItem', () => ({
  default: ({ children }: { children?: ReactNode }) => <div>{children}</div>
}))

import { ActionsSection } from './ActionsSection'

const SRC = 'maps/00000000-0000-0000-0000-000000000000.png'

function fixture(): { project: ProjectData; activeNode: MapNode } {
  const project = createEmptyProject()
  const node: MapNode = {
    id: 'node-1',
    parentId: null,
    name: 'מפה',
    kind: 'place',
    depth: 0,
    image: { src: SRC, widthPx: 100, heightPx: 100 },
    calibration: { pixelsPerMeter: 10 }
  }
  project.mapNodes = [node]
  return { project, activeNode: node }
}

function renderActions(): string {
  const { project, activeNode } = fixture()
  return renderToStaticMarkup(
    <ActionsSection
      project={project}
      activeNode={activeNode}
      onAddRoot={() => {}}
      onAddChild={() => {}}
      onRenameNode={() => {}}
      onDeleteSubtree={() => {}}
      onOpenSituationReport={() => {}}
      onExportProject={() => {}}
      onExportProjectFolder={() => {}}
      onImportReady={() => {}}
      onImportError={() => {}}
    />
  )
}

describe('ActionsSection (M10)', () => {
  it('shows node actions, save, export, and menu items in edit mode', () => {
    state.appMode = 'edit'
    const html = renderActions()

    expect(html).toContain(he.actions.title)
    expect(html).toContain(he.map.nodeToolbar.addRoot)
    expect(html).toContain(he.map.vectorMap.create)
    expect(html).toContain(he.map.nodeToolbar.addChild)
    expect(html).toContain(he.map.nodeToolbar.rename)
    expect(html).toContain(he.map.nodeToolbar.delete)
    expect(html).toContain(he.map.nodeToolbar.situationReport)
    expect(html).toContain(he.common.save)
    expect(html).toContain(he.reports.exportProject)
    expect(html).toContain(he.reports.exportProjectJson)
    expect(html).toContain(he.reports.exportProjectFolder)
    expect(html).toContain(he.import.menuButton)
    expect(html).toContain(he.import.menuFile)
    expect(html).toContain(he.import.menuFolder)
    expect(html).toContain(he.about.open)
    expect(html).toContain(`${he.theme.label}: ${he.theme.system}`)
  })

  it('hides edit actions, save, and import in view/use mode but keeps report and export', () => {
    state.appMode = 'use'
    const html = renderActions()

    expect(html).toContain(he.actions.title)
    expect(html).not.toContain(he.map.nodeToolbar.addRoot)
    expect(html).not.toContain(he.map.vectorMap.create)
    expect(html).not.toContain(he.map.nodeToolbar.addChild)
    expect(html).not.toContain(he.map.nodeToolbar.rename)
    expect(html).not.toContain(he.map.nodeToolbar.delete)
    expect(html).not.toContain(he.common.save)
    expect(html).not.toContain(he.import.menuButton)
    expect(html).not.toContain(he.import.menuFile)
    expect(html).not.toContain(he.import.menuFolder)
    expect(html).toContain(he.map.nodeToolbar.situationReport)
    expect(html).toContain(he.reports.exportProject)
    expect(html).toContain(he.reports.exportProjectJson)
    expect(html).toContain(he.about.open)
    expect(html).toContain(`${he.theme.label}: ${he.theme.system}`)
  })
})
