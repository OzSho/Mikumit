import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createEmptyProject } from '../../../shared/data/createEmptyProject'
import type { ProjectData } from '../../../shared/domain/types'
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

import { GroupFormDialog } from './GroupFormDialog'

describe('GroupFormDialog create mode (F4)', () => {
  it('renders the add title with prefilled default values', () => {
    projectState.project = createEmptyProject()
    const html = renderToStaticMarkup(
      <GroupFormDialog
        open
        onClose={() => {}}
        initial={{
          mapNodeId: 'node-1',
          label: 'קבוצה 1',
          headcount: 1,
          position: { x: 12.5, y: 8 }
        }}
      />
    )

    expect(html).toContain(he.forms.group.titleAdd)
    expect(html).toContain('value="קבוצה 1"')
    expect(html).toContain('value="1"')
    expect(html).toContain('value="12.500"')
    expect(html).toContain('value="8"')
  })
})
