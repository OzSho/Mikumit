import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../../../shared/data/createEmptyProject'
import type { MapNode, ProjectData } from '../../../shared/domain/types'
import { he } from '../i18n/he'
import {
  countProjectEntities,
  formatImportSnackbar,
  formatPreviewCounts,
  groupConflicts,
  parseProjectJson,
  prepareReplaceProject,
  validateFolderImport,
  type ImportApplySummary
} from './importUi'

const UUID_1 = '123e4567-e89b-12d3-a456-426614174001'
const UUID_2 = '123e4567-e89b-12d3-a456-426614174002'
const SRC_1 = `maps/${UUID_1}.png`
const SRC_2 = `maps/${UUID_2}.png`

function node(id: string, src: string): MapNode {
  return {
    id,
    parentId: null,
    name: id,
    kind: 'place',
    depth: 0,
    image: { src, widthPx: 100, heightPx: 80 },
    calibration: { pixelsPerMeter: 10 }
  }
}

function projectWithNodes(): ProjectData {
  const project = createEmptyProject()
  project.shelterTypes = []
  project.mapNodes = [node('node-1', SRC_1)]
  project.activeMapNodeId = 'node-1'
  return project
}

describe('parseProjectJson', () => {
  it('parses and validates a valid project JSON string', () => {
    const project = projectWithNodes()
    const result = parseProjectJson(JSON.stringify(project))
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.meta.name).toBe(project.meta.name)
      expect(result.data.mapNodes).toHaveLength(1)
    }
  })

  it('returns a visible parse error for invalid JSON', () => {
    const result = parseProjectJson('{not valid')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors).toHaveLength(1)
      expect(result.errors[0]).toContain(he.import.parseError.split('{message}')[0].trim())
    }
  })

  it('returns validation errors for structurally invalid projects', () => {
    const invalid = { ...projectWithNodes(), schemaVersion: 2 }
    const result = parseProjectJson(JSON.stringify(invalid))
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.join(' ')).toContain('קובץ מגרסה חדשה יותר')
    }
  })
})

describe('validateFolderImport', () => {
  it('rejects a folder with missing shelter-data.json', () => {
    const result = validateFolderImport({ dataJson: null, mapsFiles: [] })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.join(' ')).toContain('shelter-data.json')
  })

  it('rejects a folder missing a referenced map image with תיקייה לא שלמה', () => {
    const project = projectWithNodes()
    project.mapNodes.push(node('node-2', SRC_2))
    const result = validateFolderImport({
      dataJson: JSON.stringify(project),
      mapsFiles: [`${UUID_1}.png`]
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors.join(' ')).toContain('תיקייה לא שלמה')
    }
  })

  it('accepts a complete folder and ignores extra files', () => {
    const project = projectWithNodes()
    const result = validateFolderImport({
      dataJson: JSON.stringify(project),
      mapsFiles: [`${UUID_1}.png`, 'extra-image.jpg']
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.mapNodes[0].image.src).toBe(SRC_1)
      expect(result.mapsFiles).toEqual([`${UUID_1}.png`, 'extra-image.jpg'])
    }
  })

  it('propagates parse and validation errors', () => {
    const parseError = validateFolderImport({ dataJson: 'not json', mapsFiles: [] })
    expect(parseError.ok).toBe(false)

    const invalid = validateFolderImport({
      dataJson: JSON.stringify({ ...projectWithNodes(), schemaVersion: 0 }),
      mapsFiles: [`${UUID_1}.png`]
    })
    expect(invalid.ok).toBe(false)
    if (!invalid.ok) expect(invalid.errors.join(' ')).toContain('אין מסלול המרה מגרסה קודמת')
  })
})

describe('counts and formatting', () => {
  it('counts all entity arrays', () => {
    const project = createEmptyProject()
    expect(countProjectEntities(project)).toEqual({
      shelters: 0,
      groups: 0,
      coverageZones: 0,
      alertZones: 0,
      assignments: 0,
      shelterTypes: 6,
      mapNodes: 0
    })
  })

  it('formats preview counts with alert zones only when nonzero', () => {
    const project = createEmptyProject()
    project.shelterTypes = []
    const withoutAlert = formatPreviewCounts(project)
    expect(withoutAlert).toContain('0 מקלטים')
    expect(withoutAlert).toContain('0 מפות')
    expect(withoutAlert).not.toContain('אזורי התראה')

    project.alertZones = [
      {
        id: 'az1',
        name: 'אזור',
        alertSeconds: 90,
        polygon: [{ lat: 1, lng: 1 }]
      }
    ]
    expect(formatPreviewCounts(project)).toContain('1 אזורי התראה')
  })

  it('formats snackbar counts omitting zeros and appends skipped/missing counts', () => {
    const summary: ImportApplySummary = {
      mode: 'merge',
      addedCounts: {
        shelters: 2,
        groups: 1,
        coverageZones: 0,
        alertZones: 0,
        assignments: 0,
        shelterTypes: 0,
        mapNodes: 1
      },
      unchangedCounts: {
        shelters: 0,
        groups: 0,
        coverageZones: 0,
        alertZones: 0,
        assignments: 0,
        shelterTypes: 0,
        mapNodes: 0
      },
      skippedConflictCount: 1,
      missingImageCount: 2
    }

    const text = formatImportSnackbar(summary)
    expect(text).toContain('יובאו: 2 מקלטים, 1 קבוצות, 1 מפות')
    expect(text).toContain('דולגו 1 פריטים קיימים')
    expect(text).toContain('2 תמונות חסרות')
    expect(text).not.toContain('אזורי התראה')
  })

  it('formats zero added counts and includes alert zones when nonzero', () => {
    const emptySummary: ImportApplySummary = {
      mode: 'replace',
      addedCounts: {
        shelters: 0,
        groups: 0,
        coverageZones: 0,
        alertZones: 0,
        assignments: 0,
        shelterTypes: 0,
        mapNodes: 0
      },
      unchangedCounts: {
        shelters: 0,
        groups: 0,
        coverageZones: 0,
        alertZones: 0,
        assignments: 0,
        shelterTypes: 0,
        mapNodes: 0
      },
      skippedConflictCount: 0,
      missingImageCount: 0
    }
    expect(formatImportSnackbar(emptySummary)).toBe(he.import.snackbarNoItems)

    const withAlerts: ImportApplySummary = {
      ...emptySummary,
      addedCounts: { ...emptySummary.addedCounts, alertZones: 3 }
    }
    expect(formatImportSnackbar(withAlerts)).toContain('3 אזורי התראה')
  })
})

describe('groupConflicts', () => {
  it('groups by entity kind order and sorts items by id', () => {
    const groups = groupConflicts([
      { kind: 'mapNodes', id: 'n2', localLabel: 'מפה' },
      { kind: 'shelters', id: 'z', localLabel: 'בת' },
      { kind: 'shelters', id: 'a', localLabel: 'א' },
      { kind: 'alertZones', id: 'az1', incomingLabel: 'אזור' }
    ])

    expect(groups.map((group) => group.kind)).toEqual([
      'shelters',
      'alertZones',
      'mapNodes'
    ])
    expect(groups[0].label).toBe(he.import.kinds.shelters)
    expect(groups[0].items.map((item) => item.id)).toEqual(['a', 'z'])
    expect(groups[1].items[0]).toMatchObject({ id: 'az1', incomingLabel: 'אזור' })
  })

  it('returns an empty array for no conflicts', () => {
    expect(groupConflicts([])).toEqual([])
  })
})

describe('prepareReplaceProject', () => {
  it('keeps a valid incoming activeMapNodeId unchanged', () => {
    const project = projectWithNodes()
    const prepared = prepareReplaceProject(project)
    expect(prepared).toBe(project)
    expect(prepared.activeMapNodeId).toBe('node-1')
  })

  it('falls back to root when incoming activeMapNodeId is null or invalid', () => {
    const project = projectWithNodes()
    project.mapNodes.push({
      ...node('child', SRC_2),
      parentId: 'node-1',
      depth: 1,
      kind: 'area'
    })
    project.activeMapNodeId = 'missing'
    const prepared = prepareReplaceProject(project)
    expect(prepared.activeMapNodeId).toBe('node-1')

    project.activeMapNodeId = null
    expect(prepareReplaceProject(project).activeMapNodeId).toBe('node-1')
  })

  it('returns null activeMapNodeId when there are no map nodes', () => {
    const project = createEmptyProject()
    project.activeMapNodeId = 'missing'
    const prepared = prepareReplaceProject(project)
    expect(prepared.activeMapNodeId).toBeNull()
  })
})
