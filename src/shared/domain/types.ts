/**
 * Shelter Manager — shared domain contract.
 *
 * RULES FOR AGENTS:
 * - This file is the single source of truth for data shapes.
 * - Do not edit it without an explicit decision in DECISIONS.md.
 * - All geometry is in meters unless the field name says Px.
 * - Map-node local frame: origin = image top-left, x right, y down.
 */

export type ID = string;
export type ISODate = string;       // "YYYY-MM-DD"
export type ISODateTime = string;   // ISO-8601

export const SCHEMA_VERSION = 1;

export interface Point2D {
  x: number;
  y: number;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export type AppMode = 'edit' | 'use';
export type MapSourceKind = 'offline' | 'online';
export type DataSourceKind = 'localJson' | 'remote';
export type AlertSource = 'mapDefault' | 'alertZone' | 'manual';
export type CapacitySource = 'area' | 'people';

export interface ProjectSettings {
  walkSpeedMps: number;
  safetyFactor: number;
  defaultM2PerPerson: number;
  fallbackAlertSeconds: number;
  displayBucketMinutes: 15 | 30 | 60;
  radiusOverridePolicy: 'clamp-with-warning';
  defaultMode: AppMode;
  mapSource: MapSourceKind;
  dataSource: DataSourceKind;
}

export const DOMAIN_DEFAULTS = {
  walkSpeedMps: 1.3,
  safetyFactor: 0.8,
  defaultM2PerPerson: 0.25,
  fallbackAlertSeconds: 60,
  displayBucketMinutes: 15,
  maxMapDepth: 3,
} as const;

export type Footprint =
  | { kind: 'rect'; widthM: number; heightM: number }
  | { kind: 'polygon'; points: Point2D[] };

export interface ShelterType {
  id: ID;
  name: string;
  builtIn: boolean;
  /** Hidden from palette and type manager (internal placeholder types). */
  hidden?: boolean;
  m2PerPerson: number;
  defaultAreaM2?: number;
  footprint: Footprint;
  color: string;
  icon?: string;
}

export interface Shelter {
  id: ID;
  typeId: ID;
  mapNodeId: ID;
  position: Point2D;
  geo?: GeoPoint;
  /** Intrinsic footprint override for custom-polygon shelters (points relative to position). */
  customFootprint?: Footprint;
  /** Clockwise rotation in degrees around position; undefined or 0 means no rotation. */
  rotationDeg?: number;

  capacitySource: CapacitySource;
  areaM2?: number;
  capacityPeople: number;

  alertSeconds: number;
  alertSource: AlertSource;

  radiusMeters: number;
  radiusIsOverride: boolean;

  constructionDate?: ISODate;
  lastInspectionDate?: ISODate;
  label?: string;
  notes?: string;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface GroupLocation {
  mapNodeId: ID;
  position: Point2D;
  geo?: GeoPoint;
  addressText?: string;
}

export interface Group {
  id: ID;
  label: string;
  headcount: number;
  location: GroupLocation;
  notes?: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface TimeWindow {
  /** 0..1439, minutes since midnight. */
  startMinute: number;
  /** 0..1439. If endMinute <= startMinute the window wraps past midnight. */
  endMinute: number;
  /** 0 = Sunday .. 6 = Saturday. Omit for every day. */
  days?: number[];
}

export interface Assignment {
  id: ID;
  groupId: ID;
  shelterId: ID;
  count: number;
  timeWindows: TimeWindow[];
  notes?: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface CoverageZone {
  id: ID;
  mapNodeId: ID;
  name: string;
  polygon: Point2D[];
  color?: string;
}

export interface AlertZone {
  id: ID;
  name: string;
  alertSeconds: number;
  polygon: GeoPoint[];
}

export type MapNodeKind = 'place' | 'area' | 'building' | 'custom';

export interface MapImage {
  src: string;
  widthPx: number;
  heightPx: number;
}

export interface MapCalibration {
  pixelsPerMeter: number;
}

export interface MapNode {
  id: ID;
  parentId: ID | null;
  name: string;
  kind: MapNodeKind;
  /** 0 = root/place, 1 = area, 2 = building, 3 = detail. Max 3. */
  depth: number;
  /** Image map nodes require both image and calibration. */
  image?: MapImage;
  calibration?: MapCalibration;
  /** Vector map nodes require vector and have no image/calibration. */
  vector?: {
    packId: string;
    bounds: { north: number; south: number; east: number; west: number };
  };
  /** Top-left of this image, in meters, in the parent node's frame. */
  anchorOnParent?: Point2D;
  /** Root nodes only, offline mode. */
  defaultAlertSeconds?: number;
}

export interface ProjectMeta {
  name: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface ProjectData {
  schemaVersion: number;
  meta: ProjectMeta;
  settings: ProjectSettings;
  shelterTypes: ShelterType[];
  shelters: Shelter[];
  groups: Group[];
  assignments: Assignment[];
  coverageZones: CoverageZone[];
  alertZones: AlertZone[];
  mapNodes: MapNode[];
  activeMapNodeId: ID | null;
}

/* ---------- Derived / analysis types (not persisted) ---------- */

export interface ShelterUtilization {
  shelterId: ID;
  capacityPeople: number;
  assignedPeakPeople: number;
  utilizationPercent: number;
  isOverCapacity: boolean;
  fullAtAllTimes: boolean;
  hasFreeCapacityAtAllTimes: boolean;
  freeSlots: TimeWindow[];
}

export interface ZoneMetrics {
  zoneId: ID;
  demandPeople: number;
  coveredPeople: number;
  coveragePercent: number;
}

export interface RadiusComputation {
  defaultRadiusMeters: number;
  effectiveRadiusMeters: number;
  clamped: boolean;
  warning?: string;
}

export interface GroupAllocationSummary {
  groupId: ID;
  headcount: number;
  assignedPeople: number;
  unassignedPeople: number;
  portions: Array<{
    shelterId: ID;
    count: number;
    timeWindows: TimeWindow[];
  }>;
}
