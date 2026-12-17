import { resolveShelterCapacity } from '../domain/capacity'
import { pointInRadius } from '../domain/coverage'
import { distance } from '../domain/geometry'
import { shelterUtilization } from '../domain/time'
import type { ID, ISODateTime, ProjectData } from '../domain/types'
import { escapeHtml } from './escapeHtml'
import { reportFilenameBase } from './filenames'
import {
  formatReportDate,
  formatReportNumber,
  formatReportPercent,
  formatReportTimeWindows
} from './format'
import {
  renderDefinitionList,
  renderNote,
  renderReportDocument,
  renderReportTable,
  renderSection,
  renderUtilizationBar,
  renderWarning
} from './htmlHelpers'
import { reportStrings } from './reportStrings'
import {
  REPORT_FORMAT_VERSION,
  type ReportBundle,
  type ShelterReportAssignment,
  type ShelterReportJson
} from './reportTypes'

function compareStrings(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

export function buildShelterReportJson(
  project: ProjectData,
  shelterId: ID,
  exportedAt: ISODateTime = new Date().toISOString()
): ShelterReportJson {
  const shelter = project.shelters.find((candidate) => candidate.id === shelterId)
  if (shelter === undefined) {
    throw new RangeError('reports.shelterNotFound')
  }
  const type = project.shelterTypes.find((candidate) => candidate.id === shelter.typeId)
  if (type === undefined) {
    throw new RangeError('reports.shelterTypeNotFound')
  }

  const utilization = shelterUtilization(shelter, project.assignments, type)
  const groupsById = new Map(project.groups.map((group) => [group.id, group]))

  const assignments: ShelterReportAssignment[] = project.assignments
    .filter((assignment) => assignment.shelterId === shelter.id)
    .flatMap((assignment) => {
      const group = groupsById.get(assignment.groupId)
      if (group === undefined) return []
      const distanceToShelter = distance(group.location.position, shelter.position)
      const coveredByRadius = pointInRadius(
        group.location.position,
        shelter.position,
        shelter.radiusMeters
      )
      return [
        {
          groupId: group.id,
          groupLabel: group.label,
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
          distanceToShelter,
          coveredByRadius
        }
      ]
    })
    .sort(
      (a, b) =>
        compareStrings(a.groupLabel, b.groupLabel) || compareStrings(a.groupId, b.groupId)
    )

  return {
    kind: 'shelter',
    exportedAt,
    schemaVersion: REPORT_FORMAT_VERSION,
    shelter: {
      ...shelter,
      typeName: type.name,
      typeColor: type.color
    },
    type,
    utilization,
    assignments
  }
}

export function buildShelterReportHtml(
  project: ProjectData,
  report: ShelterReportJson
): string {
  const capacity = resolveShelterCapacity(report.shelter, report.type)
  const labelDisplay =
    report.shelter.label !== undefined && report.shelter.label.trim() !== ''
      ? report.shelter.label.trim()
      : report.type.name
  const capacitySourceLabel =
    report.shelter.capacitySource === 'area'
      ? reportStrings.sources.area
      : reportStrings.sources.people
  const notes =
    report.shelter.notes !== undefined && report.shelter.notes.trim() !== ''
      ? report.shelter.notes
      : reportStrings.unknown.notSet

  const details = renderSection(
    reportStrings.sections.shelterDetails,
    renderDefinitionList([
      [reportStrings.fields.label, labelDisplay],
      [reportStrings.fields.type, report.type.name],
      [
        reportStrings.fields.area,
        `${formatReportNumber(capacity.areaM2, 3)} ${reportStrings.units.squareMeters}`
      ],
      [
        reportStrings.fields.capacity,
        `${capacity.capacityPeople} ${reportStrings.units.people}`
      ],
      [reportStrings.fields.capacitySource, capacitySourceLabel],
      [
        reportStrings.fields.alertSeconds,
        `${formatReportNumber(report.shelter.alertSeconds, 3)} ${reportStrings.units.seconds}`
      ],
      [
        reportStrings.fields.radius,
        `${formatReportNumber(report.shelter.radiusMeters, 3)} ${reportStrings.units.meters}`
      ],
      [reportStrings.fields.constructionDate, formatReportDate(report.shelter.constructionDate)],
      [
        reportStrings.fields.lastInspectionDate,
        formatReportDate(report.shelter.lastInspectionDate)
      ],
      [reportStrings.fields.notes, notes]
    ])
  )

  const utilizationParts: string[] = []
  utilizationParts.push(
    `<div class="utilization-row"><span>${escapeHtml(reportStrings.utilization.peak)}: ${escapeHtml(String(report.utilization.assignedPeakPeople))} / ${escapeHtml(String(report.utilization.capacityPeople))}</span><span>${escapeHtml(formatReportPercent(report.utilization.utilizationPercent))}</span></div>`
  )
  utilizationParts.push(
    renderUtilizationBar(
      report.utilization.utilizationPercent,
      report.utilization.isOverCapacity
    )
  )
  if (report.utilization.isOverCapacity) {
    utilizationParts.push(renderWarning(reportStrings.utilization.overCapacity))
  }
  if (report.utilization.fullAtAllTimes) {
    utilizationParts.push(renderNote(reportStrings.utilization.fullAtAllTimes))
  }
  if (report.utilization.hasFreeCapacityAtAllTimes) {
    utilizationParts.push(renderNote(reportStrings.utilization.hasFreeCapacityAtAllTimes))
  }
  const utilization = renderSection(
    reportStrings.sections.utilization,
    utilizationParts.join('\n')
  )

  const assignments = renderSection(
    reportStrings.sections.assignments,
    renderReportTable({
      columns: [
        reportStrings.tableHeads.groupLabel,
        reportStrings.tableHeads.count,
        reportStrings.tableHeads.timeWindows,
        reportStrings.tableHeads.distance,
        reportStrings.tableHeads.covered
      ],
      rows: report.assignments.map((assignment) => [
        assignment.groupLabel,
        String(assignment.count),
        formatReportTimeWindows(assignment.timeWindows),
        formatReportNumber(assignment.distanceToShelter, 1),
        assignment.coveredByRadius
          ? reportStrings.coveredIndicator.yes
          : reportStrings.coveredIndicator.no
      ]),
      emptyText: reportStrings.empty.shelterAssignments
    })
  )

  return renderReportDocument({
    title: reportStrings.titles.shelter,
    projectName: project.meta.name,
    exportedAt: report.exportedAt,
    schemaVersion: report.schemaVersion,
    bodyHtml: [details, utilization, assignments].join('\n')
  })
}

export function buildShelterReport(
  project: ProjectData,
  shelterId: ID,
  now: Date = new Date()
): ReportBundle<ShelterReportJson> {
  const json = buildShelterReportJson(project, shelterId, now.toISOString())
  const html = buildShelterReportHtml(project, json)
  const nameSource =
    json.shelter.label !== undefined && json.shelter.label.trim() !== ''
      ? json.shelter.label.trim()
      : json.type.name
  return {
    reportType: 'shelter',
    json,
    html,
    filenameBase: reportFilenameBase('shelter', nameSource, now)
  }
}
