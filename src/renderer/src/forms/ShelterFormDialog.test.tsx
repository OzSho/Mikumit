import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createEmptyProject } from '../../../shared/data/createEmptyProject'
import type { ProjectData, Shelter } from '../../../shared/domain/types'
import { he } from '../i18n/he'

const projectState = vi.hoisted(() => ({ project: null as ProjectData | null }))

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

vi.mock('@mui/material/Dialog', () => ({
  default: ({ children }: { children?: ReactNode }) => <div>{children}</div>
}))

import { ShelterFormDialog } from './ShelterFormDialog'

const now = '2026-01-01T00:00:00.000Z'

function fixtureShelter(overrides: Partial<Shelter> = {}): Shelter {
  return {
    id: 's1',
    typeId: 'rehavam',
    mapNodeId: 'node-1',
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople: 10,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 62.4,
    radiusIsOverride: false,
    label: 'מקלט 1',
    createdAt: now,
    updatedAt: now,
    ...overrides
  }
}

describe('ShelterFormDialog rotation field (M11)', () => {
  it('shows the rotation field prefilled with the shelter rotation', () => {
    projectState.project = createEmptyProject()
    const html = renderToStaticMarkup(
      <ShelterFormDialog shelter={fixtureShelter({ rotationDeg: 45 })} open onClose={() => {}} />
    )

    expect(html).toContain(he.forms.shelter.rotationDeg)
    expect(html).toContain('value="45"')
  })
})

describe('ShelterFormDialog custom polygon branch (M11 S4b)', () => {
  const customShelter = fixtureShelter({
    typeId: 'customPolygon',
    customFootprint: {
      kind: 'polygon',
      points: [
        { x: -5, y: -5 },
        { x: 5, y: -5 },
        { x: 5, y: 5 },
        { x: -5, y: 5 }
      ]
    },
    areaM2: 100,
    capacitySource: 'area',
    capacityPeople: 50
  })

  it('shows width, height and capacity and hides type/capacity source/area fields', () => {
    projectState.project = createEmptyProject()
    const html = renderToStaticMarkup(
      <ShelterFormDialog shelter={customShelter} open onClose={() => {}} />
    )

    expect(html).toContain(he.forms.shelter.widthM)
    expect(html).toContain(he.forms.shelter.heightM)
    expect(html).toContain(he.forms.shelter.capacityPeople)
    expect(html).toContain('value="10"')
    expect(html).toContain('value="50"')
    expect(html).toContain(he.forms.shelter.derivedCapacity)
    expect(html).toContain(he.forms.shelter.derivedArea)
    expect(html).not.toContain(he.forms.shelter.capacitySource)
    expect(html).not.toContain(he.forms.shelter.areaM2)
    expect(html).not.toContain(he.forms.shelter.sourceArea)
  })

  it('shows the type selector and capacity source for standard shelters', () => {
    projectState.project = createEmptyProject()
    const html = renderToStaticMarkup(
      <ShelterFormDialog shelter={fixtureShelter()} open onClose={() => {}} />
    )

    expect(html).toContain(he.forms.shelter.type)
    expect(html).toContain(he.forms.shelter.capacitySource)
    expect(html).not.toContain(he.forms.shelter.widthM)
  })
})
