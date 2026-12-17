export type ReportFilenameKind = 'shelter' | 'group' | 'zone' | 'project' | 'situation'

const MAX_SLUG_LENGTH = 50
const FALLBACK_SLUG = 'report'
const HOSTILE_CHARS = /[\s\\/:*?"<>|]+/g

/**
 * Builds a filesystem-safe filename slug. Preserves Hebrew letters, strips
 * hostile characters, collapses/trims hyphens, caps at 50 characters and
 * falls back to "report" when nothing remains.
 */
export function slugForFilename(name: string): string {
  if (typeof name !== 'string') return FALLBACK_SLUG
  const cleaned = name
    .toLowerCase()
    .replace(HOSTILE_CHARS, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
  const capped = Array.from(cleaned).slice(0, MAX_SLUG_LENGTH).join('').replace(/-+$/g, '')
  return capped.length > 0 ? capped : FALLBACK_SLUG
}

/** Local calendar date as YYYY-MM-DD, not UTC. */
export function localDateStamp(date: Date): string {
  if (!Number.isFinite(date.getTime())) {
    throw new RangeError('reports.invalidDate')
  }
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function reportFilenameBase(
  kind: ReportFilenameKind,
  name: string,
  date: Date
): string {
  return `${kind}-${slugForFilename(name)}-${localDateStamp(date)}`
}

export function withReportExtension(base: string, ext: 'pdf' | 'json'): string {
  return `${base}.${ext}`
}
