import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { createEmptyProject } from '../../../shared/data/createEmptyProject'
import type { Group, MapNode, ProjectData } from '../../../shared/domain/types'
import { he } from '../i18n/he'

const projectState = vi.hoisted(() => ({
  project: null as ProjectData | null,
  activeNodeId: 'node-1' as string | null,
  appMode: 'edit' as 'edit' | 'use',
  viewport: { tx: 0, ty: 0, scale: 10 },
  paneSize: { width: 800, height: 600 },
  selected: null as unknown
}))

vi.mock('../stores/projectStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../stores/projectStore')>()
  const useProjectStore = (
    selector: (store: { project: ProjectData | null }) => unknown
  ): unknown => selector({ project: projectState.project })
  return {
    ...actual,
    useProjectStore: useProjectStore as unknown as typeof actual.useProjectStore
  }
})

vi.mock('../stores/mapStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../stores/mapStore')>()
  const useMapStore = (selector: (store: Record<string, unknown>) => unknown): unknown =>
    selector({
      activeNodeId: projectState.activeNodeId,
      appMode: projectState.appMode,
      viewport: projectState.viewport,
      paneSize: projectState.paneSize,
      setSelectedEntity: (entity: unknown) => {
        projectState.selected = entity
      }
    })
  return {
    ...actual,
    useMapStore: useMapStore as unknown as typeof actual.useMapStore
  }
})

import { GroupsPanel } from './GroupsPanel'

const now = '2026-01-01T00:00:00.000Z'
const SRC = 'maps/00000000-0000-0000-0000-000000000000.png'

function fixture(): ProjectData {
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
  const group = (id: string, label: string, headcount: number): Group => ({
    id,
    label,
    headcount,
    location: { mapNodeId: 'node-1', position: { x: 0, y: 0 } },
    createdAt: now,
    updatedAt: now
  })
  project.mapNodes = [node]
  project.groups = [group('g1', 'קבוצה 1', 5), group('g2', 'קבוצה 2', 12)]
  return project
}

describe('GroupsPanel (F4)', () => {
  it('lists all groups with label and headcount and shows add button in edit mode', () => {
    projectState.project = fixture()
    projectState.activeNodeId = 'node-1'
    projectState.appMode = 'edit'
    const html = renderToStaticMarkup(<GroupsPanel />)

    expect(html).toContain(he.groupsPanel.title)
    expect(html).toContain(he.groupsPanel.add)
    expect(html).toContain('קבוצה 1')
    expect(html).toContain('>5<')
    expect(html).toContain('קבוצה 2')
    expect(html).toContain('>12<')
  })

  it('hides the add button in use mode but keeps the list clickable', () => {
    projectState.project = fixture()
    projectState.appMode = 'use'
    const html = renderToStaticMarkup(<GroupsPanel />)

    expect(html).not.toContain(he.groupsPanel.add)
    expect(html).toContain('קבוצה 1')
    expect(html).toContain('group-row')
  })

  it('disables add and shows calibrate-first hint on an uncalibrated node', () => {
    const project = fixture()
    project.mapNodes[0] = { ...project.mapNodes[0], calibration: { pixelsPerMeter: 0 } }
    projectState.project = project
    projectState.appMode = 'edit'
    const html = renderToStaticMarkup(<GroupsPanel />)

    expect(html).toContain(he.map.placement.calibrateFirst)
    expect(html).toContain('disabled=""')
  })
})
