import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createEmptyProject } from '../../../shared/data/createEmptyProject'
import type { Assignment, Group, ProjectData, Shelter } from '../../../shared/domain/types'
import { he } from '../i18n/he'

const projectState = vi.hoisted(() => ({ project: null as ProjectData | null }))

vi.mock('../stores/projectStore', () => {
  const useProjectStore = Object.assign(
    (selector: (state: { project: ProjectData | null }) => unknown) =>
      selector({ project: projectState.project }),
    {
      getState: () => ({
        project: projectState.project,
        replaceProject: () => {}
      })
    }
  )
  return { useProjectStore }
})

vi.mock('@mui/material/Dialog', () => ({
  default: ({ children }: { children?: ReactNode }) => <div>{children}</div>
}))

import { AssignmentDialog } from './AssignmentDialog'

const now = '2026-01-01T00:00:00.000Z'

function makeProject(): { project: ProjectData; assignment: Assignment } {
  const project = createEmptyProject()
  const shelter: Shelter = {
    id: 's1',
    typeId: 'rehavam',
    mapNodeId: 'node-1',
    position: { x: 0, y: 0 },
    capacitySource: 'people',
    capacityPeople: 10,
    alertSeconds: 60,
    alertSource: 'mapDefault',
    radiusMeters: 50,
    radiusIsOverride: false,
    label: 'מקלט 1',
    createdAt: now,
    updatedAt: now
  }
  const group: Group = {
    id: 'g1',
    label: 'קבוצה 1',
    headcount: 10,
    location: { mapNodeId: 'node-1', position: { x: 0, y: 0 } },
    createdAt: now,
    updatedAt: now
  }
  const assignment: Assignment = {
    id: 'a1',
    groupId: 'g1',
    shelterId: 's1',
    count: 3,
    timeWindows: [{ startMinute: 0, endMinute: 0 }],
    createdAt: now,
    updatedAt: now
  }
  project.shelters = [shelter]
  project.groups = [group]
  project.assignments = [assignment]
  return { project, assignment }
}

describe('AssignmentDialog live preview (F9)', () => {
  it('shows live group remainder and shelter free space for the current draft', () => {
    const { project, assignment } = makeProject()
    projectState.project = project

    const html = renderToStaticMarkup(
      <AssignmentDialog
        open
        target={{ mode: 'group', groupId: 'g1', assignment }}
        onClose={() => {}}
      />
    )

    expect(html).toContain(`${he.assignment.liveRemainder.split('{count}')[0]}<bdi>7</bdi>`)
    expect(html).toContain(`${he.assignment.liveShelterFree.split('{count}')[0]}<bdi>7</bdi>`)
  })
})
