import { describe, expect, it } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createEmptyProject } from '../data/createEmptyProject'
import type { ProjectData } from '../domain/types'
import { LocalJsonAdapter } from '../data/localJsonAdapter'
import { reportStrings } from './reportStrings'
import { buildProjectReport, buildProjectReportHtml, buildProjectReportJson } from './projectReport'

function makeProject(): ProjectData {
  const project = createEmptyProject()
  project.meta.name = 'פרויקט <בדיקה> & "מיוחד"'
  project.shelters = [{ id: 's1' } as never, { id: 's2' } as never]
  project.groups = [{ id: 'g1' } as never, { id: 'g2' } as never, { id: 'g3' } as never]
  project.coverageZones = [{ id: 'z1' } as never]
  project.assignments = [
    { id: 'a1' } as never,
    { id: 'a2' } as never,
    { id: 'a3' } as never,
    { id: 'a4' } as never
  ]
  return project
}

describe('buildProjectReportJson', () => {
  it('returns ProjectData as-is with no wrapper', () => {
    const project = makeProject()
    const json = buildProjectReportJson(project)

    expect(json).toBe(project)
    expect('kind' in (json as unknown as Record<string, unknown>)).toBe(false)
    expect(json.schemaVersion).toBe(project.schemaVersion)
    expect(JSON.parse(JSON.stringify(json))).toEqual(project)
  })

  it('round-trips through LocalJsonAdapter.loadAll after writing the exported JSON', async () => {
    const project = makeProject()
    const dir = await mkdtemp(join(tmpdir(), 'shelter-m7-roundtrip-'))
    try {
      await writeFile(
        join(dir, 'shelter-data.json'),
        `${JSON.stringify(buildProjectReportJson(project), null, 2)}\n`,
        'utf8'
      )
      const adapter = new LocalJsonAdapter({ primaryDir: dir, fallbackDir: dir })
      const result = await adapter.loadAll()
      expect(result.data).toEqual(project)
      expect(result.migrated).toBe(false)
      expect(result.location.path).toBe(join(dir, 'shelter-data.json'))
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('buildProjectReportHtml', () => {
  it('renders the escaped project summary with counts and exportedAt', () => {
    const project = makeProject()
    const html = buildProjectReportHtml(project, new Date(2026, 5, 16, 10, 0, 0))

    expect(html).toContain('<html lang="he" dir="rtl">')
    expect(html).toContain(reportStrings.titles.project)
    expect(html).toContain('פרויקט &lt;בדיקה&gt; &amp; &quot;מיוחד&quot;')
    expect(html).not.toContain('<בדיקה>')
    expect(html).toContain(reportStrings.sections.projectSummary)
    expect(html).toContain(`${reportStrings.fields.shelters}</dt><dd>2</dd>`)
    expect(html).toContain(`${reportStrings.fields.groups}</dt><dd>3</dd>`)
    expect(html).toContain(`${reportStrings.fields.zones}</dt><dd>1</dd>`)
    expect(html).toContain(`${reportStrings.fields.assignments}</dt><dd>4</dd>`)
    expect(html).toContain(reportStrings.header.exportedAt)
    expect(html).toContain(reportStrings.footer.producedBy)
  })
})

describe('buildProjectReport', () => {
  it('returns project json, summary html, and a Hebrew filename base', () => {
    const project = makeProject()
    const bundle = buildProjectReport(project, new Date(2026, 5, 16, 10, 0, 0))

    expect(bundle.reportType).toBe('project')
    expect(bundle.json).toBe(project)
    expect(bundle.html).toContain(reportStrings.sections.projectSummary)
    expect(bundle.filenameBase).toMatch(/^project-.+-2026-06-16$/)
    expect(bundle.filenameBase).toContain('פרויקט')
  })
})
