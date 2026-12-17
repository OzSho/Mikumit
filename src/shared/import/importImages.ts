import type { ProjectData } from '../domain/types'

export interface ImageCopyPlan {
  toCopy: string[]
  toDelete: string[]
}

function unique(items: readonly string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of items) {
    if (seen.has(item)) continue
    seen.add(item)
    result.push(item)
  }
  return result
}

export function mapFilesToSrcSet(mapsFiles: readonly string[]): Set<string> {
  const result = new Set<string>()
  for (const fileName of mapsFiles) {
    result.add(`maps/${fileName}`)
  }
  return result
}

export function listMissingImages(
  data: ProjectData,
  existingSrcSet: ReadonlySet<string>
): string[] {
  const missing = new Set<string>()
  const result: string[] = []

  for (const node of data.mapNodes) {
    const src = node?.image?.src
    if (typeof src !== 'string' || src.length === 0) continue
    if (existingSrcSet.has(src) || missing.has(src)) continue
    missing.add(src)
    result.push(src)
  }

  return result
}

export function computeImageCopyPlan(
  incomingMaps: string[],
  existingMaps: string[],
  mode: 'merge' | 'replace'
): ImageCopyPlan {
  const incoming = unique(incomingMaps)
  const existing = unique(existingMaps)

  if (mode === 'replace') {
    return { toCopy: incoming, toDelete: existing }
  }

  const existingSet = new Set(existing)
  return {
    toCopy: incoming.filter((fileName) => !existingSet.has(fileName)),
    toDelete: []
  }
}
