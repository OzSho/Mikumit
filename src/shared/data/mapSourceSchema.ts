export interface MapSourceConfig {
  schemaVersion: 1
  serverUrl: string
  layer: string
  token: string
}

export const MAP_SOURCE_FILE_NAME = 'map-source.json'
export const MAP_SOURCE_SCHEMA_VERSION = 1

export type MapSourceValidationResult =
  { ok: true; config: MapSourceConfig } | { ok: false; errors: string[] }

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code <= 0x1f || code === 0x7f) return true
  }
  return false
}

export function validateMapSourceConfig(value: unknown): MapSourceValidationResult {
  const errors: string[] = []
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ok: false, errors: ['config.invalid'] }
  }
  const record = value as Record<string, unknown>

  if (record.schemaVersion !== MAP_SOURCE_SCHEMA_VERSION) {
    errors.push('schemaVersion.invalid')
  }

  let serverUrl: string | undefined
  if (typeof record.serverUrl === 'string') {
    const trimmed = record.serverUrl.trim()
    let validUrl = false
    if (trimmed.length > 0 && !/\s/.test(trimmed) && !hasControlChars(trimmed)) {
      try {
        const parsed = new URL(trimmed)
        validUrl = parsed.protocol === 'http:' || parsed.protocol === 'https:'
      } catch {
        validUrl = false
      }
    }
    if (validUrl) {
      serverUrl = trimmed
    } else {
      errors.push('serverUrl.invalid')
    }
  } else {
    errors.push('serverUrl.invalid')
  }

  let layer: string | undefined
  if (typeof record.layer === 'string') {
    const trimmed = record.layer.trim()
    if (trimmed.length > 0 && !hasControlChars(trimmed)) {
      layer = trimmed
    } else {
      errors.push('layer.empty')
    }
  } else {
    errors.push('layer.empty')
  }

  const token =
    typeof record.token === 'string' && record.token.length > 0 && !hasControlChars(record.token)
      ? record.token
      : undefined
  if (token === undefined) {
    errors.push('token.empty')
  }

  if (errors.length > 0 || serverUrl === undefined || layer === undefined || token === undefined) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    config: {
      schemaVersion: MAP_SOURCE_SCHEMA_VERSION,
      serverUrl,
      layer,
      token
    }
  }
}
