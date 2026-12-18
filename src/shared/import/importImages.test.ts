import { describe, expect, it } from 'vitest'
import { createEmptyProject } from '../data/createEmptyProject'
import type { MapNode, ProjectData } from '../domain/types'
import { computeImageCopyPlan, listMissingImages, mapFilesToSrcSet } from './importImages'

const UUID_1 = '123e4567-e89b-12d3-a456-426614174001'
const UUID_2 = '123e4567-e89b-12d3-a456-426614174002'
const UUID_3 = '123e4567-e89b-12d3-a456-426614174003'

function nodeWithSrc(id: string, src: string): MapNode {
  return {
    id,
    parentId: null,
    name: id,
    kind: 'place',
    depth: 0,
    image: { src, widthPx: 10, heightPx: 10 },
    calibration: { pixelsPerMeter: 10 }
  }
}

function projectWithNodes(srcs: string[]): ProjectData {
  const project = createEmptyProject()
  project.mapNodes = srcs.map((src, index) => nodeWithSrc(`node-${index}`, src))
  return project
}

describe('mapFilesToSrcSet', () => {
  it('prefixes bare filenames with maps/', () => {
    expect([...mapFilesToSrcSet(['a.png', 'b.jpg'])]).toEqual(['maps/a.png', 'maps/b.jpg'])
  })

  it('returns an empty set for no files', () => {
    expect(mapFilesToSrcSet([]).size).toBe(0)
  })
})

describe('listMissingImages', () => {
  it('returns an empty list when there are no map nodes', () => {
    expect(listMissingImages(createEmptyProject(), new Set())).toEqual([])
  })

  it('returns missing src values in first-seen order without duplicates', () => {
    const s1 = `maps/${UUID_1}.png`
    const s2 = `maps/${UUID_2}.jpg`
    const s3 = `maps/${UUID_3}.webp`
    const project = projectWithNodes([s1, s2, s1, s3])
    const existing = mapFilesToSrcSet([`${UUID_1}.png`, `${UUID_2}.jpg`])

    expect(listMissingImages(project, existing)).toEqual([s3])
  })

  it('returns all src values when none exist locally', () => {
    const s1 = `maps/${UUID_1}.png`
    const s2 = `maps/${UUID_2}.jpg`
    const project = projectWithNodes([s1, s2])

    expect(listMissingImages(project, new Set())).toEqual([s1, s2])
  })

  it('returns no missing images when all exist', () => {
    const s1 = `maps/${UUID_1}.png`
    const project = projectWithNodes([s1])

    expect(listMissingImages(project, mapFilesToSrcSet([`${UUID_1}.png`]))).toEqual([])
  })
})

describe('computeImageCopyPlan', () => {
  it('handles empty inputs in both modes', () => {
    expect(computeImageCopyPlan([], [], 'merge')).toEqual({ toCopy: [], toDelete: [] })
    expect(computeImageCopyPlan([], [], 'replace')).toEqual({ toCopy: [], toDelete: [] })
  })

  it('merge copies only incoming files that do not exist locally and deletes nothing', () => {
    expect(computeImageCopyPlan(['a.png', 'b.png', 'c.png'], ['b.png'], 'merge')).toEqual({
      toCopy: ['a.png', 'c.png'],
      toDelete: []
    })
  })

  it('merge copies nothing when all incoming files exist', () => {
    expect(computeImageCopyPlan(['a.png'], ['a.png', 'b.png'], 'merge')).toEqual({
      toCopy: [],
      toDelete: []
    })
  })

  it('replace copies all incoming files and deletes all existing files', () => {
    expect(computeImageCopyPlan(['a.png', 'b.png'], ['b.png', 'c.png'], 'replace')).toEqual({
      toCopy: ['a.png', 'b.png'],
      toDelete: ['b.png', 'c.png']
    })
  })

  it('deduplicates and preserves order', () => {
    expect(
      computeImageCopyPlan(['b.png', 'a.png', 'b.png'], ['c.png', 'c.png'], 'replace')
    ).toEqual({
      toCopy: ['b.png', 'a.png'],
      toDelete: ['c.png']
    })
    expect(computeImageCopyPlan(['b.png', 'a.png', 'b.png'], ['a.png'], 'merge')).toEqual({
      toCopy: ['b.png'],
      toDelete: []
    })
  })
})
