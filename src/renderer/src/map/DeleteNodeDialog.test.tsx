import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../../../shared/data/createEmptyProject'
import type { Group, MapNode, ProjectData, Shelter } from '../../../shared/domain/types'
import { deleteMapNodeSubtree, planDeleteMapNode } from '../../../shared/map/deleteMapNode'
import { he } from '../i18n/he'
import { DeleteNodeDialog } from './DeleteNodeDialog'

const now = '2026-01-01T00:00:00.000Z'

function node(id: string, parentId: string | null, depth: number): MapNode {
  const kinds = ['place', 'area', 'building', 'custom'] as const
  return {
    id,
    parentId,
    name: `מפה ${id}`,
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

function fixtureProject(): ProjectData {
  const project = createEmptyProject()
  project.mapNodes = [node('root', null, 0), node('area', 'root', 1), node('building', 'area', 2)]
  project.activeMapNodeId = 'building'
  const shelter: Shelter = {
    id: 's1',
    typeId: 'rehavam',
    mapNodeId: 'building',
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople: 4,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 62.4,
    radiusIsOverride: false,
    createdAt: now,
    updatedAt: now
  }
  const group: Group = {
    id: 'g1',
    label: 'קבוצה',
    headcount: 10,
    location: { mapNodeId: 'area', position: { x: 0, y: 0 } },
    createdAt: now,
    updatedAt: now
  }
  project.shelters = [shelter]
  project.groups = [group]
  return project
}

describe('DeleteNodeDialog', () => {
  it('shows the reference warning for a fixture shelter/group and still exposes confirm', () => {
    const project = fixtureProject()
    const plan = planDeleteMapNode(project, 'area')
    expect(plan).not.toBeNull()

    const html = renderToStaticMarkup(
      <DeleteNodeDialog
        node={plan!.node}
        references={plan!.references}
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    )

    expect(html).toContain(he.map.delete.warningTitle)
    expect(html).toContain(
      'מפות: <bdi>2</bdi>, מקלטים: <bdi>1</bdi>, קבוצות: <bdi>1</bdi>, אזורי כיסוי: <bdi>0</bdi>, שיוכים: <bdi>0</bdi>'
    )
    expect(html).toContain(he.map.delete.confirm)
  })

  it('omits the warning when nothing references the subtree', () => {
    const project = fixtureProject()
    project.shelters = []
    project.groups = []
    const plan = planDeleteMapNode(project, 'building')
    expect(plan).not.toBeNull()

    const html = renderToStaticMarkup(
      <DeleteNodeDialog
        node={plan!.node}
        references={plan!.references}
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    )

    expect(html).not.toContain(he.map.delete.warningTitle)
  })

  it('deleting the referenced fixture cascades entities on confirm', () => {
    const project = fixtureProject()
    const result = deleteMapNodeSubtree(project, 'area')

    expect(result).not.toBeNull()
    expect(result?.deletedIds.has('area')).toBe(true)
    expect(result?.deletedIds.has('building')).toBe(true)
    expect(result?.project.mapNodes.map((entry) => entry.id)).toEqual(['root'])
    expect(result?.project.shelters).toEqual([])
    expect(result?.project.groups).toEqual([])
  })
})
