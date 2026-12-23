import { describe, expect, it } from 'vitest'
import type { MapNode } from '../../domain/types'
import {
  isVectorMapNode,
  partitionLoadedMapNodes,
  validateMapNodeSource
} from './vectorNodes'

const SRC = 'maps/123e4567-e89b-12d3-a456-426614174000.png'
const PACK_ID = '123e4567-e89b-12d3-a456-426614174000'
const BOUNDS = { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }

function imageNode(): MapNode {
  return {
    id: 'img',
    parentId: null,
    name: 'image',
    kind: 'place',
    depth: 0,
    image: { src: SRC, widthPx: 100, heightPx: 80 },
    calibration: { pixelsPerMeter: 10 }
  }
}

function vectorNode(): MapNode {
  return {
    id: 'vec',
    parentId: null,
    name: 'vector',
    kind: 'place',
    depth: 0,
    vector: { packId: PACK_ID, bounds: BOUNDS }
  }
}

describe('validateMapNodeSource', () => {
  it('accepts image+calibration nodes and vector nodes', () => {
    expect(validateMapNodeSource(imageNode())).toMatchObject({ ok: true, source: 'image' })
    expect(validateMapNodeSource(vectorNode())).toMatchObject({ ok: true, source: 'vector' })
    expect(isVectorMapNode(vectorNode())).toBe(true)
    expect(isVectorMapNode(imageNode())).toBe(false)
  })

  it('rejects nodes with neither or both sources', () => {
    const neither = { id: 'x', name: 'x' }
    expect(validateMapNodeSource(neither)).toMatchObject({
      ok: false,
      errors: ['mapNode.missingSource']
    })
    const both = { ...imageNode(), ...vectorNode() }
    expect(validateMapNodeSource(both)).toMatchObject({
      ok: false,
      errors: ['mapNode.multipleSources']
    })
  })

  it('rejects malformed vector pack ids and bounds', () => {
    expect(
      validateMapNodeSource({
        ...vectorNode(),
        vector: { packId: 'not-a-uuid', bounds: BOUNDS }
      })
    ).toMatchObject({ ok: false, errors: ['mapNode.invalidVector'] })
    expect(
      validateMapNodeSource({
        ...vectorNode(),
        vector: { packId: PACK_ID, bounds: { ...BOUNDS, north: BOUNDS.south } }
      })
    ).toMatchObject({ ok: false, errors: ['mapNode.invalidVector'] })
  })

  it('rejects malformed image or calibration fields', () => {
    const badImage = imageNode()
    badImage.image = { src: '../bad.png', widthPx: 100, heightPx: 100 }
    expect(validateMapNodeSource(badImage)).toMatchObject({
      ok: false,
      errors: ['mapNode.invalidImage']
    })
    const badCalibration = { ...imageNode(), calibration: { pixelsPerMeter: -1 } }
    expect(validateMapNodeSource(badCalibration)).toMatchObject({
      ok: false,
      errors: ['mapNode.invalidImageCalibration']
    })
  })
})

describe('partitionLoadedMapNodes', () => {
  it('keeps valid nodes and quarantines invalid ones with raw data', () => {
    const rawInvalid = { id: 'bad', name: 'Bad node' }
    const result = partitionLoadedMapNodes([imageNode(), rawInvalid, vectorNode()])
    expect(result.nodes.map((node) => node.id)).toEqual(['img', 'vec'])
    expect(result.invalid).toHaveLength(1)
    expect(result.invalid[0]).toMatchObject({
      id: 'bad',
      name: 'Bad node',
      reason: 'mapNode.missingSource'
    })
    expect(result.invalid[0].raw).toBe(rawInvalid)
    expect(result.invalid[0].key).toContain('bad')
  })
})
