import {
  DOMAIN_DEFAULTS,
  SCHEMA_VERSION,
  type ProjectData,
  type ProjectSettings,
  type ShelterType
} from '../domain/types'
import { buildCustomPolygonShelterType } from '../map/customPolygon'

const BUILT_IN_SHELTER_TYPES: ShelterType[] = [
  {
    id: 'rehavam',
    name: 'מקלט רווח',
    builtIn: true,
    m2PerPerson: DOMAIN_DEFAULTS.defaultM2PerPerson,
    defaultAreaM2: 20,
    footprint: { kind: 'rect', widthM: 4, heightM: 5 },
    color: '#2E7D32'
  },
  {
    id: 'migunit',
    name: 'מיגונית',
    builtIn: true,
    m2PerPerson: DOMAIN_DEFAULTS.defaultM2PerPerson,
    defaultAreaM2: 9,
    footprint: { kind: 'rect', widthM: 3, heightM: 3 },
    color: '#1565C0'
  },
  {
    id: 'mamad',
    name: 'ממ״ד',
    builtIn: true,
    m2PerPerson: DOMAIN_DEFAULTS.defaultM2PerPerson,
    defaultAreaM2: 9,
    footprint: { kind: 'rect', widthM: 3, heightM: 3 },
    color: '#6A1B9A'
  },
  {
    id: 'miklat',
    name: 'מקלט',
    builtIn: true,
    m2PerPerson: DOMAIN_DEFAULTS.defaultM2PerPerson,
    defaultAreaM2: 100,
    footprint: { kind: 'rect', widthM: 10, heightM: 10 },
    color: '#EF6C00'
  },
  {
    id: 'mamak',
    name: 'ממ״ק',
    builtIn: true,
    m2PerPerson: DOMAIN_DEFAULTS.defaultM2PerPerson,
    defaultAreaM2: 50,
    footprint: { kind: 'rect', widthM: 5, heightM: 10 },
    color: '#00838F'
  },
  buildCustomPolygonShelterType()
]

function createDefaultSettings(): ProjectSettings {
  return {
    walkSpeedMps: DOMAIN_DEFAULTS.walkSpeedMps,
    safetyFactor: DOMAIN_DEFAULTS.safetyFactor,
    defaultM2PerPerson: DOMAIN_DEFAULTS.defaultM2PerPerson,
    fallbackAlertSeconds: DOMAIN_DEFAULTS.fallbackAlertSeconds,
    displayBucketMinutes: DOMAIN_DEFAULTS.displayBucketMinutes,
    radiusOverridePolicy: 'clamp-with-warning',
    defaultMode: 'edit',
    mapSource: 'offline',
    dataSource: 'localJson'
  }
}

export function createEmptyProject(overrides?: Partial<ProjectSettings>): ProjectData {
  const now = new Date().toISOString()

  return {
    schemaVersion: SCHEMA_VERSION,
    meta: {
      name: 'פרויקט חדש',
      createdAt: now,
      updatedAt: now
    },
    settings: {
      ...createDefaultSettings(),
      ...overrides
    },
    shelterTypes: BUILT_IN_SHELTER_TYPES.map((type) => ({
      ...type,
      footprint: { ...type.footprint }
    })),
    shelters: [],
    groups: [],
    assignments: [],
    coverageZones: [],
    alertZones: [],
    mapNodes: [],
    activeMapNodeId: null
  }
}
