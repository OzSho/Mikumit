import { DATA_FILE_NAME } from '../../../shared/data/dataFileName'
import {
  listMissingImages,
  mapFilesToSrcSet
} from '../../../shared/import/importImages'
import type { EntityKind, MergeConflict } from '../../../shared/import/mergeProject'
import { rootOf } from '../../../shared/map/treePaths'
import type { ProjectData } from '../../../shared/domain/types'
import { validateImportShape } from '../../../shared/import/validateProjectData'
import { he } from '../i18n/he'

export type ImportParseResult =
  | { ok: true; data: ProjectData }
  | { ok: false; errors: string[] }

export interface ImportSource {
  kind: 'file' | 'folder'
  path: string
  data: ProjectData
  mapsFiles?: string[]
}

export interface ImportApplySummary {
  mode: 'merge' | 'replace'
  addedCounts: Record<EntityKind, number>
  unchangedCounts: Record<EntityKind, number>
  skippedConflictCount: number
  missingImageCount: number
}

export interface FolderListingLike {
  dataJson: string | null
  mapsFiles: string[]
}

export type FolderImportResult =
  | { ok: true; data: ProjectData; mapsFiles: string[] }
  | { ok: false; errors: string[] }

export interface ConflictGroup {
  kind: EntityKind
  label: string
  items: MergeConflict[]
}

export const ENTITY_KIND_ORDER: readonly EntityKind[] = [
  'shelters',
  'groups',
  'coverageZones',
  'alertZones',
  'assignments',
  'shelterTypes',
  'mapNodes'
]

export function kindLabel(kind: EntityKind): string {
  return he.import.kinds[kind]
}

export function emptyEntityCounts(): Record<EntityKind, number> {
  return {
    shelters: 0,
    groups: 0,
    coverageZones: 0,
    alertZones: 0,
    assignments: 0,
    shelterTypes: 0,
    mapNodes: 0
  }
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function parseProjectJson(content: string): ImportParseResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch (error) {
    return {
      ok: false,
      errors: [he.import.parseError.replace('{message}', describeError(error))]
    }
  }
  return validateImportShape(parsed)
}

export function validateFolderImport(listing: FolderListingLike): FolderImportResult {
  if (listing.dataJson === null) {
    return {
      ok: false,
      errors: [he.import.folderMissingData.replace('{fileName}', DATA_FILE_NAME)]
    }
  }

  const parsed = parseProjectJson(listing.dataJson)
  if (!parsed.ok) return parsed

  const missing = listMissingImages(parsed.data, mapFilesToSrcSet(listing.mapsFiles))
  if (missing.length > 0) {
    return {
      ok: false,
      errors: [he.import.folderIncomplete.replace('{count}', String(missing.length))]
    }
  }

  return { ok: true, data: parsed.data, mapsFiles: listing.mapsFiles }
}

export function countProjectEntities(data: ProjectData): Record<EntityKind, number> {
  return {
    shelters: data.shelters.length,
    groups: data.groups.length,
    coverageZones: data.coverageZones.length,
    alertZones: data.alertZones.length,
    assignments: data.assignments.length,
    shelterTypes: data.shelterTypes.length,
    mapNodes: data.mapNodes.length
  }
}

function formatCountItem(count: number, kind: EntityKind): string {
  return `${count} ${kindLabel(kind)}`
}

export function formatPreviewCounts(data: ProjectData): string {
  const counts = countProjectEntities(data)
  const parts: string[] = []
  for (const kind of ENTITY_KIND_ORDER) {
    if (kind === 'alertZones' && counts.alertZones === 0) continue
    parts.push(formatCountItem(counts[kind], kind))
  }
  return parts.join(', ')
}

export function formatImportSnackbar(summary: ImportApplySummary): string {
  const parts: string[] = []
  for (const kind of ENTITY_KIND_ORDER) {
    const count = summary.addedCounts[kind]
    if (count > 0) parts.push(formatCountItem(count, kind))
  }

  const base =
    parts.length > 0
      ? he.import.snackbarImported.replace('{items}', parts.join(', '))
      : he.import.snackbarNoItems

  const extras: string[] = []
  if (summary.skippedConflictCount > 0) {
    extras.push(
      he.import.skippedConflicts.replace('{count}', String(summary.skippedConflictCount))
    )
  }
  if (summary.missingImageCount > 0) {
    extras.push(
      he.import.missingImagesShort.replace('{count}', String(summary.missingImageCount))
    )
  }

  return extras.length > 0 ? `${base} · ${extras.join(', ')}` : base
}

export function groupConflicts(conflicts: readonly MergeConflict[]): ConflictGroup[] {
  const byKind = new Map<EntityKind, MergeConflict[]>()
  for (const conflict of conflicts) {
    const existing = byKind.get(conflict.kind)
    if (existing === undefined) {
      byKind.set(conflict.kind, [conflict])
    } else {
      existing.push(conflict)
    }
  }

  const groups: ConflictGroup[] = []
  for (const kind of ENTITY_KIND_ORDER) {
    const items = byKind.get(kind)
    if (items === undefined || items.length === 0) continue
    groups.push({
      kind,
      label: kindLabel(kind),
      items: [...items].sort((a, b) => a.id.localeCompare(b.id))
    })
  }
  return groups
}

function fallbackRootId(data: ProjectData): string | null {
  const nodes = data.mapNodes
  if (nodes.length === 0) return null
  const directRoot = nodes.find((node) => node.parentId === null)
  if (directRoot !== undefined) return directRoot.id
  try {
    return rootOf(nodes, nodes[0].id).id
  } catch {
    return null
  }
}

export function prepareReplaceProject(incoming: ProjectData): ProjectData {
  const active = incoming.activeMapNodeId
  if (
    active !== null &&
    incoming.mapNodes.some((node) => node.id === active)
  ) {
    return incoming
  }
  const rootId = fallbackRootId(incoming)
  if (rootId === active) return incoming
  return { ...incoming, activeMapNodeId: rootId }
}
