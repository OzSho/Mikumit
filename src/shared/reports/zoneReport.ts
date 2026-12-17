import type { Assignment, ID, ISODateTime, ProjectData } from '../domain/types'
import { activeCountAtMinute } from '../domain/time'
import {
  collectUncoveredGroups,
  filterUncoveredGroupsInZone,
  type UncoveredGroupRow
} from '../map/uncoveredPredicates'
import { zoneMetricsForNode } from '../map/zoneAnalysis'
import { reportFilenameBase } from './filenames'
import { formatReportPercent } from './format'
import {
  renderDefinitionList,
  renderReportDocument,
  renderReportTable,
  renderSection
} from './htmlHelpers'
import { reportStrings } from './reportStrings'
import {
  REPORT_FORMAT_VERSION,
  type ReportBundle,
  type ZoneReportJson,
  type ZoneReportUncoveredGroup
} from './reportTypes'

const MINUTES_PER_DAY = 1440
const DAYS_PER_WEEK = 7

function compareStrings(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

function sanitizeCount(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

/**
 * Worst-case temporal gap for a group: the maximum over the week of
 * max(0, headcount - activeCountAtMinute). Uses M2 activeCountAtMinute
 * directly; membership/inclusion comes from the M6 union helper.
 */
function worstTemporalGapHeadcount(
  headcount: number,
  groupAssignments: readonly Assignment[]
): number {
  const safeHeadcount = sanitizeCount(headcount)
  if (safeHeadcount === 0) return 0
  const assignments = [...groupAssignments]
  let worstGap = 0

  for (let day = 0; day < DAYS_PER_WEEK; day += 1) {
    for (let minute = 0; minute < MINUTES_PER_DAY; minute += 1) {
      const active = activeCountAtMinute(assignments, minute, day)
      const gap = Math.max(0, safeHeadcount - active)
      if (gap > worstGap) {
        worstGap = gap
        if (worstGap >= safeHeadcount) return worstGap
      }
    }
  }
  return worstGap
}

function buildUncoveredRow(
  row: UncoveredGroupRow,
  assignmentsByGroup: Map<ID, Assignment[]>
): ZoneReportUncoveredGroup {
  const groupAssignments = assignmentsByGroup.get(row.group.id) ?? []
  const temporalUncoveredHeadcount = row.temporalUncovered
    ? worstTemporalGapHeadcount(row.headcount, groupAssignments)
    : 0
  return {
    groupId: row.group.id,
    label: row.group.label,
    headcount: row.headcount,
    uncoveredHeadcount: row.uncovered,
    temporalUncoveredHeadcount
  }
}

function sortUncoveredRows(rows: ZoneReportUncoveredGroup[]): ZoneReportUncoveredGroup[] {
  return [...rows].sort((a, b) => {
    const maxA = Math.max(a.uncoveredHeadcount, a.temporalUncoveredHeadcount)
    const maxB = Math.max(b.uncoveredHeadcount, b.temporalUncoveredHeadcount)
    if (maxA !== maxB) return maxB - maxA
    return compareStrings(a.label, b.label) || compareStrings(a.groupId, b.groupId)
  })
}

export function buildZoneReportJson(
  project: ProjectData,
  zoneId: ID,
  exportedAt: ISODateTime = new Date().toISOString()
): ZoneReportJson {
  const zone = project.coverageZones.find((candidate) => candidate.id === zoneId)
  if (zone === undefined) {
    throw new RangeError('reports.zoneNotFound')
  }

  const metrics = zoneMetricsForNode(zone, project)
  const assignmentsByGroup = new Map<ID, Assignment[]>()
  for (const assignment of project.assignments) {
    const existing = assignmentsByGroup.get(assignment.groupId)
    if (existing === undefined) {
      assignmentsByGroup.set(assignment.groupId, [assignment])
    } else {
      existing.push(assignment)
    }
  }

  const unionRows = filterUncoveredGroupsInZone(collectUncoveredGroups(project), zone)
  const uncoveredGroups = sortUncoveredRows(
    unionRows
      .map((row) => buildUncoveredRow(row, assignmentsByGroup))
      .filter(
        (row) => row.uncoveredHeadcount > 0 || row.temporalUncoveredHeadcount > 0
      )
  )

  return {
    kind: 'zone',
    exportedAt,
    schemaVersion: REPORT_FORMAT_VERSION,
    zone,
    metrics,
    uncoveredGroups
  }
}

export function buildZoneReportHtml(
  project: ProjectData,
  report: ZoneReportJson
): string {
  const details = renderSection(
    reportStrings.sections.zoneDetails,
    renderDefinitionList([[reportStrings.fields.zoneName, report.zone.name]])
  )

  const metrics = renderSection(
    reportStrings.sections.metrics,
    renderDefinitionList([
      [reportStrings.fields.demand, String(report.metrics.demandPeople)],
      [reportStrings.fields.covered, String(report.metrics.coveredPeople)],
      [
        reportStrings.fields.coveragePercent,
        formatReportPercent(report.metrics.coveragePercent)
      ]
    ])
  )

  const uncovered = renderSection(
    reportStrings.sections.uncoveredGroups,
    renderReportTable({
      columns: [
        reportStrings.tableHeads.groupLabel,
        reportStrings.tableHeads.headcount,
        reportStrings.tableHeads.uncoveredSpatial,
        reportStrings.tableHeads.uncoveredTemporal
      ],
      rows: report.uncoveredGroups.map((group) => [
        group.label,
        String(group.headcount),
        String(group.uncoveredHeadcount),
        String(group.temporalUncoveredHeadcount)
      ]),
      emptyText: reportStrings.empty.zoneUncovered
    })
  )

  return renderReportDocument({
    title: reportStrings.titles.zone,
    projectName: project.meta.name,
    exportedAt: report.exportedAt,
    schemaVersion: report.schemaVersion,
    bodyHtml: [details, metrics, uncovered].join('\n')
  })
}

export function buildZoneReport(
  project: ProjectData,
  zoneId: ID,
  now: Date = new Date()
): ReportBundle<ZoneReportJson> {
  const json = buildZoneReportJson(project, zoneId, now.toISOString())
  const html = buildZoneReportHtml(project, json)
  return {
    reportType: 'zone',
    json,
    html,
    filenameBase: reportFilenameBase('zone', json.zone.name, now)
  }
}
