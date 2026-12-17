import { pointInRadius } from '../domain/coverage'
import { distance } from '../domain/geometry'
import { peakConcurrency } from '../domain/time'
import type { ID, ISODateTime, ProjectData, Shelter, ShelterType } from '../domain/types'
import { reportFilenameBase } from './filenames'
import {
  formatReportNumber,
  formatReportTimeWindows
} from './format'
import {
  renderDefinitionList,
  renderNote,
  renderReportDocument,
  renderReportTable,
  renderSection
} from './htmlHelpers'
import { reportStrings } from './reportStrings'
import {
  REPORT_FORMAT_VERSION,
  type GroupReportAssignment,
  type GroupReportJson,
  type ReportBundle
} from './reportTypes'

function compareStrings(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

function shelterLabelFor(shelter: Shelter, type: ShelterType | undefined): string {
  if (shelter.label !== undefined && shelter.label.trim() !== '') {
    return shelter.label.trim()
  }
  if (type !== undefined && type.name.trim() !== '') return type.name
  return reportStrings.unknown.shelter
}

function sanitizeCount(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

export function buildGroupReportJson(
  project: ProjectData,
  groupId: ID,
  exportedAt: ISODateTime = new Date().toISOString()
): GroupReportJson {
  const group = project.groups.find((candidate) => candidate.id === groupId)
  if (group === undefined) {
    throw new RangeError('reports.groupNotFound')
  }

  const sheltersById = new Map(project.shelters.map((shelter) => [shelter.id, shelter]))
  const typesById = new Map(project.shelterTypes.map((type) => [type.id, type]))
  const groupAssignmentRecords = project.assignments.filter(
    (assignment) => assignment.groupId === group.id
  )

  const assignments: GroupReportAssignment[] = groupAssignmentRecords
    .flatMap((assignment) => {
      const shelter = sheltersById.get(assignment.shelterId)
      if (shelter === undefined) return []
      const type = typesById.get(shelter.typeId)
      return [
        {
          shelterId: shelter.id,
          shelterLabel: shelterLabelFor(shelter, type),
          typeName: type?.name ?? reportStrings.unknown.type,
          count: assignment.count,
          timeWindows: assignment.timeWindows.map((window) =>
            window.days === undefined
              ? { startMinute: window.startMinute, endMinute: window.endMinute }
              : {
                  startMinute: window.startMinute,
                  endMinute: window.endMinute,
                  days: [...window.days]
                }
          ),
          distanceToShelter: distance(group.location.position, shelter.position),
          coveredByRadius: pointInRadius(
            group.location.position,
            shelter.position,
            shelter.radiusMeters
          )
        }
      ]
    })
    .sort(
      (a, b) =>
        compareStrings(a.shelterLabel, b.shelterLabel) ||
        compareStrings(a.shelterId, b.shelterId)
    )

  const { peakPeople } = peakConcurrency(groupAssignmentRecords)
  const remainder = Math.max(0, group.headcount - peakPeople)
  const totalAllocation = groupAssignmentRecords.reduce(
    (total, assignment) => total + sanitizeCount(assignment.count),
    0
  )

  return {
    kind: 'group',
    exportedAt,
    schemaVersion: REPORT_FORMAT_VERSION,
    group,
    assignments,
    summary: {
      headcount: group.headcount,
      peakAssigned: peakPeople,
      remainder,
      totalAllocation
    }
  }
}

export function buildGroupReportHtml(
  project: ProjectData,
  report: GroupReportJson
): string {
  const address =
    report.group.location.addressText !== undefined &&
    report.group.location.addressText.trim() !== ''
      ? report.group.location.addressText
      : reportStrings.fields.noAddress
  const notes =
    report.group.notes !== undefined && report.group.notes.trim() !== ''
      ? report.group.notes
      : reportStrings.unknown.notSet

  const details = renderSection(
    reportStrings.sections.groupDetails,
    renderDefinitionList([
      [reportStrings.fields.label, report.group.label],
      [reportStrings.fields.headcount, String(report.group.headcount)],
      [reportStrings.fields.address, address],
      [reportStrings.fields.notes, notes]
    ])
  )

  const summary = renderSection(
    reportStrings.sections.allocationSummary,
    [
      renderDefinitionList([
        [
          reportStrings.fields.peakAssigned,
          `${report.summary.peakAssigned} / ${report.summary.headcount}`
        ],
        [reportStrings.fields.remainder, String(report.summary.remainder)]
      ]),
      renderNote(
        `${reportStrings.fields.totalAllocation}: ${report.summary.totalAllocation}`
      )
    ].join('\n')
  )

  const assignments = renderSection(
    reportStrings.sections.assignments,
    renderReportTable({
      columns: [
        reportStrings.tableHeads.shelterLabel,
        reportStrings.tableHeads.typeName,
        reportStrings.tableHeads.count,
        reportStrings.tableHeads.timeWindows,
        reportStrings.tableHeads.distance,
        reportStrings.tableHeads.covered
      ],
      rows: report.assignments.map((assignment) => [
        assignment.shelterLabel,
        assignment.typeName,
        String(assignment.count),
        formatReportTimeWindows(assignment.timeWindows),
        formatReportNumber(assignment.distanceToShelter, 1),
        assignment.coveredByRadius
          ? reportStrings.coveredIndicator.yes
          : reportStrings.coveredIndicator.no
      ]),
      emptyText: reportStrings.empty.groupAssignments
    })
  )

  return renderReportDocument({
    title: reportStrings.titles.group,
    projectName: project.meta.name,
    exportedAt: report.exportedAt,
    schemaVersion: report.schemaVersion,
    bodyHtml: [details, summary, assignments].join('\n')
  })
}

export function buildGroupReport(
  project: ProjectData,
  groupId: ID,
  now: Date = new Date()
): ReportBundle<GroupReportJson> {
  const json = buildGroupReportJson(project, groupId, now.toISOString())
  const html = buildGroupReportHtml(project, json)
  return {
    reportType: 'group',
    json,
    html,
    filenameBase: reportFilenameBase('group', json.group.label, now)
  }
}
