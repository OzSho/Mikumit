import type { ProjectData } from '../domain/types'
import { reportFilenameBase } from './filenames'
import {
  renderDefinitionList,
  renderReportDocument,
  renderSection
} from './htmlHelpers'
import { reportStrings } from './reportStrings'
import type { ReportBundle } from './reportTypes'

/**
 * Full project export is ProjectData as-is, with no wrapper, so M8 import
 * can consume the file without translation (D073).
 */
export function buildProjectReportJson(project: ProjectData): ProjectData {
  return project
}

export function buildProjectReportHtml(
  project: ProjectData,
  now: Date = new Date()
): string {
  const counts = renderSection(
    reportStrings.sections.projectSummary,
    renderDefinitionList([
      [reportStrings.fields.shelters, String(project.shelters.length)],
      [reportStrings.fields.groups, String(project.groups.length)],
      [reportStrings.fields.zones, String(project.coverageZones.length)],
      [reportStrings.fields.assignments, String(project.assignments.length)]
    ])
  )

  return renderReportDocument({
    title: reportStrings.titles.project,
    projectName: project.meta.name,
    exportedAt: now.toISOString(),
    schemaVersion: project.schemaVersion,
    bodyHtml: counts
  })
}

export function buildProjectReport(
  project: ProjectData,
  now: Date = new Date()
): ReportBundle<ProjectData> {
  const json = buildProjectReportJson(project)
  const html = buildProjectReportHtml(project, now)
  return {
    reportType: 'project',
    json,
    html,
    filenameBase: reportFilenameBase('project', project.meta.name, now)
  }
}
