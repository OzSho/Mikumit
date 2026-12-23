import { describe, expect, it } from 'vitest'
import type { MapNode } from '../domain/types'
import { nearestAlertAncestor } from './nearestAlert'

function node(id: string, parentId: string | null, depth: number, alert?: number): MapNode {
  const kinds = ['place', 'area', 'building', 'custom'] as const
  return {
    id,
    parentId,
    name: id,
    kind: kinds[depth],
    depth,
    image: {
      src: 'maps/00000000-0000-0000-0000-000000000000.png',
      widthPx: 100,
      heightPx: 100
    },
    calibration: { pixelsPerMeter: 10 },
    ...(alert !== undefined ? { defaultAlertSeconds: alert } : {})
  }
}

describe('nearestAlertAncestor', () => {
  it('returns the root when the root has a default', () => {
    const nodes = [node('root', null, 0, 90), node('area', 'root', 1)]
    expect(nearestAlertAncestor('area', nodes)?.id).toBe('root')
  })

  it('returns an area default when the root has none', () => {
    const nodes = [node('root', null, 0), node('area', 'root', 1, 90)]
    expect(nearestAlertAncestor('area', nodes)?.id).toBe('area')
  })

  it('returns the building default under an area that also has a default', () => {
    const nodes = [
      node('root', null, 0),
      node('area', 'root', 1, 90),
      node('building', 'area', 2, 60)
    ]
    expect(nearestAlertAncestor('building', nodes)?.id).toBe('building')
  })

  it('returns null when no node has a default', () => {
    const nodes = [node('root', null, 0), node('area', 'root', 1)]
    expect(nearestAlertAncestor('area', nodes)).toBeNull()
  })

  it('returns the node itself in a single-node tree with a default', () => {
    const nodes = [node('root', null, 0, 60)]
    expect(nearestAlertAncestor('root', nodes)?.id).toBe('root')
  })
})
