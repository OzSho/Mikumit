import { resolveShelterCapacity } from '../domain/capacity'
import { pointInRadius, uncoveredGroups } from '../domain/coverage'
import { distance } from '../domain/geometry'
import { peakConcurrency, shelterUtilization } from '../domain/time'
import type {
  Assignment,
  CoverageZone,
  Group,
  ID,
  ISODateTime,
  ProjectData,
  Shelter,
  ShelterType,
  Point2D,
  ShelterUtilization
} from '../domain/types'
import {
  isCalibratedMapNode,
  isDescendantOrSelf,
  positionForAggregation
} from '../map/aggregation'
import { rootOf } from '../map/treePaths'
import { worstTemporalGapHeadcount } from '../map/uncoveredPredicates'
import { zoneMetricsForNode } from '../map/zoneAnalysis'
import { escapeHtml } from './escapeHtml'
import { reportFilenameBase } from './filenames'
import { formatReportNumber, formatReportPercent } from './format'
import {
  renderDefinitionList,
  renderReportDocument,
  renderReportTable,
  renderSection,
  renderWarning
} from './htmlHelpers'
import { reportStrings } from './reportStrings'
import {
  REPORT_FORMAT_VERSION,
  type ReportBundle,
  type SituationReportGroup,
  type SituationReportJson,
  type SituationReportShelter,
  type SituationReportZone
} from './reportTypes'

interface ShelterEntry {
  shelter: Shelter
  type: ShelterType
  position: Point2D
  label: string
  resolved: { areaM2: number; capacityPeople: number }
  utilization: ShelterUtilization
}

interface GroupEntry {
  group: Group
  position: Point2D
  headcount: number
}

function compareStrings(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

function sanitizeCount(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

function shelterLabelFor(shelter: Shelter, type: ShelterType | undefined): string {
  if (shelter.label !== undefined && shelter.label.trim() !== '') {
    return shelter.label.trim()
  }
  if (type !== undefined && type.name.trim() !== '') return type.name
  return reportStrings.unknown.shelter
}

function renderSubheading(title: string): string {
  return `<h3>${escapeHtml(title)}</h3>`
}

export function buildSituationReportJson(
  project: ProjectData,
  nodeId: ID,
  exportedAt: ISODateTime = new Date().toISOString()
): SituationReportJson {
  const nodes = project.mapNodes
  const node = nodes.find((candidate) => candidate.id === nodeId)
  if (node === undefined) {
    throw new RangeError('reports.mapNodeNotFound')
  }

  const rootNode = rootOf(nodes, nodeId)
  const typesById = new Map(project.shelterTypes.map((type) => [type.id, type]))

  const includedShelters: ShelterEntry[] = []
  for (const shelter of project.shelters) {
    if (!isDescendantOrSelf(shelter.mapNodeId, nodeId, nodes)) continue
    const type = typesById.get(shelter.typeId)
    if (type === undefined) continue
    const position = positionForAggregation(
      shelter.position,
      shelter.mapNodeId,
      nodeId,
      nodes
    )
    if (position === null) continue
    const resolved = resolveShelterCapacity(shelter, type)
    const utilization = shelterUtilization(shelter, [...project.assignments], type)
    includedShelters.push({
      shelter,
      type,
      position,
      label: shelterLabelFor(shelter, type),
      resolved,
      utilization
    })
  }

  const includedGroups: GroupEntry[] = []
  for (const group of project.groups) {
    if (!isDescendantOrSelf(group.location.mapNodeId, nodeId, nodes)) continue
    const position = positionForAggregation(
      group.location.position,
      group.location.mapNodeId,
      nodeId,
      nodes
    )
    if (position === null) continue
    includedGroups.push({
      group,
      position,
      headcount: sanitizeCount(group.headcount)
    })
  }

  const includedZones: Array<{ zone: CoverageZone; metrics: ReturnType<typeof zoneMetricsForNode> }> = []
  for (const zone of project.coverageZones) {
    if (!isDescendantOrSelf(zone.mapNodeId, nodeId, nodes)) continue
    if (
      positionForAggregation({ x: 0, y: 0 }, zone.mapNodeId, nodeId, nodes) === null
    ) {
      continue
    }
    includedZones.push({ zone, metrics: zoneMetricsForNode(zone, project) })
  }

  const assignmentsByGroup = new Map<ID, Assignment[]>()
  for (const assignment of project.assignments) {
    const existing = assignmentsByGroup.get(assignment.groupId)
    if (existing === undefined) {
      assignmentsByGroup.set(assignment.groupId, [assignment])
    } else {
      existing.push(assignment)
    }
  }

  const shelters: SituationReportShelter[] = includedShelters
    .map((entry) => ({
      id: entry.shelter.id,
      label: entry.label,
      typeName: entry.type.name,
      areaM2: entry.resolved.areaM2,
      capacityPeople: entry.resolved.capacityPeople,
      utilization: entry.utilization.utilizationPercent,
      isOverCapacity: entry.utilization.isOverCapacity
    }))
    .sort((a, b) => compareStrings(a.label, b.label) || compareStrings(a.id, b.id))

  const groups: SituationReportGroup[] = includedGroups
    .map((entry) => {
      const groupAssignments = assignmentsByGroup.get(entry.group.id) ?? []
      const { peakPeople } = peakConcurrency(groupAssignments)
      return {
        id: entry.group.id,
        label: entry.group.label,
        headcount: entry.headcount,
        peakAssigned: peakPeople,
        remainder: Math.max(0, entry.headcount - peakPeople)
      }
    })
    .sort((a, b) => compareStrings(a.label, b.label) || compareStrings(a.id, b.id))

  const zones: SituationReportZone[] = includedZones
    .map((entry) => ({
      id: entry.zone.id,
      name: entry.zone.name,
      metrics: entry.metrics
    }))
    .sort((a, b) => compareStrings(a.name, b.name) || compareStrings(a.id, b.id))

  const overcapacityShelters = includedShelters
    .filter((entry) => entry.utilization.isOverCapacity)
    .map((entry) => ({
      shelterId: entry.shelter.id,
      label: entry.label,
      overBy: entry.utilization.assignedPeakPeople - entry.utilization.capacityPeople
    }))
    .sort(
      (a, b) =>
        compareStrings(a.label, b.label) || compareStrings(a.shelterId, b.shelterId)
    )

  const transformedGroups: Group[] = includedGroups.map((entry) => ({
    ...entry.group,
    location: {
      ...entry.group.location,
      position: entry.position
    }
  }))
  const transformedShelters: Shelter[] = includedShelters.map((entry) => ({
    ...entry.shelter,
    position: entry.position
  }))
  const spatialRows = uncoveredGroups(
    transformedGroups,
    transformedShelters,
    project.assignments
  )
  const spatialByGroup = new Map(spatialRows.map((row) => [row.groupId, row]))

  const uncoveredGroupProblems = includedGroups
    .flatMap((entry) => {
      const spatial = spatialByGroup.get(entry.group.id)
      const groupAssignments = assignmentsByGroup.get(entry.group.id) ?? []
      const temporal = worstTemporalGapHeadcount(entry.group.headcount, groupAssignments)
      const uncovered = spatial?.uncoveredHeadcount ?? 0
      if (uncovered <= 0 && temporal <= 0) return []
      return [
        {
          groupId: entry.group.id,
          label: entry.group.label,
          uncoveredHeadcount: uncovered,
          temporalUncoveredHeadcount: temporal
        }
      ]
    })
    .sort(
      (a, b) => compareStrings(a.label, b.label) || compareStrings(a.groupId, b.groupId)
    )

  const includedGroupsById = new Map(includedGroups.map((entry) => [entry.group.id, entry]))
  const includedSheltersById = new Map(
    includedShelters.map((entry) => [entry.shelter.id, entry])
  )
  const outsideRadiusAssignments = project.assignments
    .flatMap((assignment) => {
      const groupEntry = includedGroupsById.get(assignment.groupId)
      const shelterEntry = includedSheltersById.get(assignment.shelterId)
      if (groupEntry === undefined || shelterEntry === undefined) return []
      if (
        pointInRadius(
          groupEntry.position,
          shelterEntry.position,
          shelterEntry.shelter.radiusMeters
        )
      ) {
        return []
      }
      return [
        {
          groupId: groupEntry.group.id,
          groupLabel: groupEntry.group.label,
          shelterId: shelterEntry.shelter.id,
          shelterLabel: shelterEntry.label,
          distanceM: distance(groupEntry.position, shelterEntry.position),
          radiusM: shelterEntry.shelter.radiusMeters
        }
      ]
    })
    .sort(
      (a, b) =>
        compareStrings(a.groupLabel, b.groupLabel) ||
        compareStrings(a.shelterLabel, b.shelterLabel) ||
        compareStrings(a.groupId, b.groupId) ||
        compareStrings(a.shelterId, b.shelterId)
    )

  return {
    kind: 'situation',
    exportedAt,
    schemaVersion: REPORT_FORMAT_VERSION,
    nodeCalibrated: isCalibratedMapNode(node),
    node: {
      id: node.id,
      name: node.name,
      kind: node.kind,
      depth: node.depth,
      parentId: node.parentId,
      rootId: rootNode.id
    },
    aggregation: {
      shelterCount: includedShelters.length,
      groupCount: includedGroups.length,
      zoneCount: includedZones.length,
      shelterCapacityTotal: includedShelters.reduce(
        (total, entry) => total + sanitizeCount(entry.resolved.capacityPeople),
        0
      ),
      groupHeadcountTotal: includedGroups.reduce(
        (total, entry) => total + entry.headcount,
        0
      )
    },
    shelters,
    groups,
    zones,
    problems: {
      overcapacityShelters,
      uncoveredGroups: uncoveredGroupProblems,
      outsideRadiusAssignments
    }
  }
}

export function buildSituationReportHtml(
  project: ProjectData,
  report: SituationReportJson
): string {
  const details = renderSection(
    reportStrings.sections.mapDetails,
    renderDefinitionList([
      [reportStrings.fields.mapName, report.node.name],
      [
        reportStrings.fields.mapKind,
        reportStrings.mapKinds[report.node.kind] ?? report.node.kind
      ],
      [reportStrings.fields.mapDepth, String(report.node.depth)],
      [reportStrings.fields.mapParent, report.node.parentId ?? reportStrings.unknown.notSet],
      [reportStrings.fields.mapRoot, report.node.rootId]
    ])
  )

  const summary = renderSection(
    reportStrings.sections.summary,
    renderDefinitionList([
      [reportStrings.fields.shelterCount, String(report.aggregation.shelterCount)],
      [reportStrings.fields.groupCount, String(report.aggregation.groupCount)],
      [reportStrings.fields.zoneCount, String(report.aggregation.zoneCount)],
      [
        reportStrings.fields.totalCapacity,
        String(report.aggregation.shelterCapacityTotal)
      ],
      [
        reportStrings.fields.totalHeadcount,
        String(report.aggregation.groupHeadcountTotal)
      ]
    ])
  )

  const shelters = renderSection(
    reportStrings.sections.shelters,
    renderReportTable({
      columns: [
        reportStrings.tableHeads.shelterLabel,
        reportStrings.tableHeads.typeName,
        reportStrings.tableHeads.area,
        reportStrings.tableHeads.capacity,
        reportStrings.tableHeads.utilization,
        reportStrings.tableHeads.overCapacity
      ],
      rows: report.shelters.map((shelter) => [
        shelter.label,
        shelter.typeName,
        formatReportNumber(shelter.areaM2, 3),
        String(shelter.capacityPeople),
        formatReportPercent(shelter.utilization),
        shelter.isOverCapacity
          ? reportStrings.booleans.yes
          : reportStrings.booleans.no
      ]),
      emptyText: reportStrings.empty.situationShelters
    })
  )

  const groups = renderSection(
    reportStrings.sections.groups,
    renderReportTable({
      columns: [
        reportStrings.tableHeads.groupLabel,
        reportStrings.tableHeads.headcount,
        reportStrings.tableHeads.peakAssigned,
        reportStrings.tableHeads.remainder
      ],
      rows: report.groups.map((group) => [
        group.label,
        String(group.headcount),
        String(group.peakAssigned),
        String(group.remainder)
      ]),
      emptyText: reportStrings.empty.situationGroups
    })
  )

  const zones = renderSection(
    reportStrings.sections.zones,
    renderReportTable({
      columns: [
        reportStrings.tableHeads.zoneName,
        reportStrings.tableHeads.demand,
        reportStrings.tableHeads.coveredPeople,
        reportStrings.tableHeads.coveragePercent
      ],
      rows: report.zones.map((zone) => [
        zone.name,
        String(zone.metrics.demandPeople),
        String(zone.metrics.coveredPeople),
        formatReportPercent(zone.metrics.coveragePercent)
      ]),
      emptyText: reportStrings.empty.situationZones
    })
  )

  const overcapacity = [
    renderSubheading(reportStrings.sections.overcapacityShelters),
    renderReportTable({
      columns: [reportStrings.tableHeads.shelterLabel, reportStrings.tableHeads.overBy],
      rows: report.problems.overcapacityShelters.map((item) => [
        item.label,
        String(item.overBy)
      ]),
      emptyText: reportStrings.empty.situationOvercapacity
    })
  ].join('\n')

  const uncovered = [
    renderSubheading(reportStrings.sections.uncoveredGroups),
    renderReportTable({
      columns: [
        reportStrings.tableHeads.groupLabel,
        reportStrings.tableHeads.uncoveredSpatial,
        reportStrings.tableHeads.uncoveredTemporal
      ],
      rows: report.problems.uncoveredGroups.map((item) => [
        item.label,
        String(item.uncoveredHeadcount),
        String(item.temporalUncoveredHeadcount)
      ]),
      emptyText: reportStrings.empty.situationUncovered
    })
  ].join('\n')

  const outsideRadius = [
    renderSubheading(reportStrings.sections.outsideRadiusAssignments),
    renderReportTable({
      columns: [
        reportStrings.tableHeads.groupLabel,
        reportStrings.tableHeads.shelterLabel,
        reportStrings.tableHeads.distance,
        reportStrings.tableHeads.radius
      ],
      rows: report.problems.outsideRadiusAssignments.map((item) => [
        item.groupLabel,
        item.shelterLabel,
        formatReportNumber(item.distanceM, 1),
        formatReportNumber(item.radiusM, 1)
      ]),
      emptyText: reportStrings.empty.situationOutsideRadius
    })
  ].join('\n')

  const problems = renderSection(
    reportStrings.sections.problems,
    [overcapacity, uncovered, outsideRadius].join('\n')
  )

  const bodyParts: string[] = []
  if (!report.nodeCalibrated) {
    bodyParts.push(renderWarning(reportStrings.warnings.uncalibratedMap))
  }
  bodyParts.push(details, summary, shelters, groups, zones, problems)

  return renderReportDocument({
    title: reportStrings.titles.situation,
    projectName: project.meta.name,
    exportedAt: report.exportedAt,
    schemaVersion: report.schemaVersion,
    bodyHtml: bodyParts.join('\n')
  })
}

export function buildSituationReport(
  project: ProjectData,
  nodeId: ID,
  now: Date = new Date()
): ReportBundle<SituationReportJson> {
  const json = buildSituationReportJson(project, nodeId, now.toISOString())
  const html = buildSituationReportHtml(project, json)
  return {
    reportType: 'situation',
    json,
    html,
    filenameBase: reportFilenameBase('situation', json.node.name, now)
  }
}
