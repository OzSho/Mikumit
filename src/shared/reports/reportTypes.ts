import type {
  CoverageZone,
  Group,
  ID,
  ISODateTime,
  MapNodeKind,
  Shelter,
  ShelterType,
  ShelterUtilization,
  TimeWindow,
  ZoneMetrics
} from '../domain/types'

export const REPORT_FORMAT_VERSION = 1 as const

export type ReportKind = 'shelter' | 'group' | 'zone' | 'project' | 'situation'

export interface ReportAssignmentBase {
  count: number
  timeWindows: TimeWindow[]
  distanceToShelter: number
  coveredByRadius: boolean
}

export interface ShelterReportAssignment extends ReportAssignmentBase {
  groupId: ID
  groupLabel: string
}

export interface ShelterReportJson {
  kind: 'shelter'
  exportedAt: ISODateTime
  schemaVersion: typeof REPORT_FORMAT_VERSION
  shelter: Shelter & { typeName: string; typeColor: string }
  type: ShelterType
  utilization: ShelterUtilization
  assignments: ShelterReportAssignment[]
}

export interface GroupReportAssignment extends ReportAssignmentBase {
  shelterId: ID
  shelterLabel: string
  typeName: string
}

export interface GroupReportSummary {
  headcount: number
  peakAssigned: number
  remainder: number
  totalAllocation: number
}

export interface GroupReportJson {
  kind: 'group'
  exportedAt: ISODateTime
  schemaVersion: typeof REPORT_FORMAT_VERSION
  group: Group
  assignments: GroupReportAssignment[]
  summary: GroupReportSummary
}

export interface ZoneReportUncoveredGroup {
  groupId: ID
  label: string
  headcount: number
  uncoveredHeadcount: number
  temporalUncoveredHeadcount: number
}

export interface ZoneReportJson {
  kind: 'zone'
  exportedAt: ISODateTime
  schemaVersion: typeof REPORT_FORMAT_VERSION
  zone: CoverageZone
  metrics: ZoneMetrics
  uncoveredGroups: ZoneReportUncoveredGroup[]
}

export interface SituationReportNode {
  id: ID
  name: string
  kind: MapNodeKind
  depth: number
  parentId: ID | null
  rootId: ID
}

export interface SituationReportAggregation {
  shelterCount: number
  groupCount: number
  zoneCount: number
  shelterCapacityTotal: number
  groupHeadcountTotal: number
}

export interface SituationReportShelter {
  id: ID
  label: string
  typeName: string
  areaM2: number
  capacityPeople: number
  utilization: number
  isOverCapacity: boolean
}

export interface SituationReportGroup {
  id: ID
  label: string
  headcount: number
  peakAssigned: number
  remainder: number
}

export interface SituationReportZone {
  id: ID
  name: string
  metrics: ZoneMetrics
}

export interface SituationReportOvercapacityShelter {
  shelterId: ID
  label: string
  overBy: number
}

export interface SituationReportUncoveredGroup {
  groupId: ID
  label: string
  uncoveredHeadcount: number
  temporalUncoveredHeadcount: number
}

export interface SituationReportOutsideRadiusAssignment {
  groupId: ID
  groupLabel: string
  shelterId: ID
  shelterLabel: string
  distanceM: number
  radiusM: number
}

export interface SituationReportProblems {
  overcapacityShelters: SituationReportOvercapacityShelter[]
  uncoveredGroups: SituationReportUncoveredGroup[]
  outsideRadiusAssignments: SituationReportOutsideRadiusAssignment[]
}

export interface SituationReportJson {
  kind: 'situation'
  exportedAt: ISODateTime
  schemaVersion: typeof REPORT_FORMAT_VERSION
  nodeCalibrated: boolean
  node: SituationReportNode
  aggregation: SituationReportAggregation
  shelters: SituationReportShelter[]
  groups: SituationReportGroup[]
  zones: SituationReportZone[]
  problems: SituationReportProblems
}

export interface ReportBundle<TJson> {
  reportType: ReportKind
  json: TJson
  html: string
  filenameBase: string
}
