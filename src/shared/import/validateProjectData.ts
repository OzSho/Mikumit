import { validateMapNodeSource } from '../map/vector/vectorNodes'
import { SCHEMA_VERSION, type ProjectData } from '../domain/types'

export type ImportValidationResult =
  { ok: true; data: ProjectData } | { ok: false; errors: string[] }

const ENTITY_ARRAY_FIELDS = [
  'shelterTypes',
  'shelters',
  'groups',
  'assignments',
  'coverageZones',
  'alertZones',
  'mapNodes'
] as const

type EntityArrayField = (typeof ENTITY_ARRAY_FIELDS)[number]

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validateEntityArray(field: EntityArrayField, items: unknown[], errors: string[]): void {
  const seenIds = new Set<string>()

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index]
    if (!isPlainObject(item)) {
      errors.push(`הפריט ${field}[${index}] אינו אובייקט תקין`)
      continue
    }

    const id = item.id
    if (typeof id !== 'string' || id.length === 0) {
      errors.push(`הפריט ${field}[${index}] חסר שדה id תקין`)
    } else if (seenIds.has(id)) {
      errors.push(`מזהה כפול בשדה ${field}: ${id}`)
    } else {
      seenIds.add(id)
    }

    if (field === 'mapNodes') {
      const validation = validateMapNodeSource(item)
      if (!validation.ok) {
        const label = typeof id === 'string' && id.length > 0 ? id : String(index)
        if (validation.errors.includes('mapNode.invalidVector')) {
          errors.push(`חבילת המפה במפה ${label} אינה תקינה`)
        } else if (validation.errors.includes('mapNode.multipleSources')) {
          errors.push(`המפה ${label} מגדירה גם תמונה וגם מפה וקטורית`)
        } else if (validation.errors.includes('mapNode.invalidImageCalibration')) {
          errors.push(`כיול המפה ${label} אינו תקין`)
        } else {
          errors.push(`כתובת התמונה במפה ${label} אינה תקינה`)
        }
      }
    }
  }
}

export function validateImportShape(parsed: unknown): ImportValidationResult {
  const errors: string[] = []

  if (!isPlainObject(parsed)) {
    return { ok: false, errors: ['הקובץ אינו אובייקט פרויקט תקין'] }
  }

  const schemaVersion = parsed.schemaVersion
  if (typeof schemaVersion !== 'number' || !Number.isFinite(schemaVersion)) {
    errors.push('השדה schemaVersion חסר או אינו מספר')
  } else if (schemaVersion > SCHEMA_VERSION) {
    errors.push(
      `קובץ מגרסה חדשה יותר (schemaVersion ${schemaVersion}); הגרסה הנתמכת היא ${SCHEMA_VERSION}`
    )
  } else if (schemaVersion < SCHEMA_VERSION) {
    errors.push(
      `אין מסלול המרה מגרסה קודמת (schemaVersion ${schemaVersion}); הגרסה הנתמכת היא ${SCHEMA_VERSION}`
    )
  }

  const meta = parsed.meta
  if (!isPlainObject(meta)) {
    errors.push('השדה meta חסר או אינו אובייקט')
  } else {
    for (const field of ['name', 'createdAt', 'updatedAt'] as const) {
      if (typeof meta[field] !== 'string') {
        errors.push(`השדה meta.${field} חייב להיות מחרוזת`)
      }
    }
  }

  if (!isPlainObject(parsed.settings)) {
    errors.push('השדה settings חסר או אינו אובייקט')
  }

  for (const field of ENTITY_ARRAY_FIELDS) {
    const value = parsed[field]
    if (!Array.isArray(value)) {
      errors.push(`השדה ${field} חסר או אינו מערך`)
      continue
    }
    validateEntityArray(field, value, errors)
  }

  const activeMapNodeId = parsed.activeMapNodeId
  if (activeMapNodeId !== null && typeof activeMapNodeId !== 'string') {
    errors.push('השדה activeMapNodeId חייב להיות מחרוזת או null')
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  return { ok: true, data: parsed as unknown as ProjectData }
}
