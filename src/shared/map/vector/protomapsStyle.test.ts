import { describe, expect, it } from 'vitest'
import { buildProtomapsStyle } from './protomapsStyle'

const PACK_ID = '123e4567-e89b-12d3-a456-426614174000'
const FALLBACK = { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }

type Layer = Record<string, unknown> & {
  id: string
  type: string
  layout?: Record<string, unknown>
  paint?: Record<string, unknown>
}

function buildStyle(): {
  style: ReturnType<typeof buildProtomapsStyle>
  layers: Layer[]
  byId: Map<string, Layer>
} {
  const style = buildProtomapsStyle({
    packId: PACK_ID,
    header: { minZoom: 15, maxZoom: 19, bounds: FALLBACK },
    fallbackBounds: FALLBACK
  })
  const layers = style.layers as unknown as Layer[]
  return { style, layers, byId: new Map(layers.map((layer) => [layer.id, layer])) }
}

describe('buildProtomapsStyle', () => {
  it('builds an offline Protomaps style with local glyphs and no sprites or network URLs', () => {
    const { style, layers, byId } = buildStyle()
    expect(style.version).toBe(8)
    expect(style.glyphs).toBe('mikumit-glyphs://{fontstack}/{range}.pbf')
    expect(style.sprite).toBeUndefined()
    const source = (style.sources as Record<string, Record<string, unknown>>).pack
    expect(source.type).toBe('vector')
    expect(source.tiles).toEqual([`mikumit-tiles://${PACK_ID}/{z}/{x}/{y}`])
    expect(source.minzoom).toBe(15)
    expect(source.maxzoom).toBe(19)
    expect(source.bounds).toEqual([34.77, 32.08, 34.79, 32.09])
    const sourceLayers = layers
      .map((layer) => layer['source-layer'])
      .filter((value): value is string => typeof value === 'string')
    expect(sourceLayers).toEqual(
      expect.arrayContaining(['earth', 'landuse', 'water', 'buildings', 'roads'])
    )
    expect(byId.get('background')?.type).toBe('background')
    expect(JSON.stringify(style)).not.toMatch(/https?:\/\//)
    expect(JSON.stringify(style)).not.toMatch(/sprite/i)
  })

  it('adds polygon-only water fill and zoom-scaled river and stream line layers', () => {
    const { layers, byId } = buildStyle()
    const water = byId.get('water')
    expect(water?.type).toBe('fill')
    expect(water?.['source-layer']).toBe('water')
    expect(water?.filter).toEqual(['==', ['geometry-type'], 'Polygon'])
    expect(water?.minzoom).toBeUndefined()
    expect((water?.paint as Record<string, unknown>)['fill-color']).toBe('#bfdbfe')

    const river = byId.get('water_river')
    expect(river?.type).toBe('line')
    expect(river?.['source-layer']).toBe('water')
    expect(river?.minzoom).toBe(9)
    expect(river?.filter).toEqual(['==', ['get', 'kind'], 'river'])
    expect(river?.paint).toEqual({
      'line-color': '#bfdbfe',
      'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 9, 0, 9.5, 1, 18, 12]
    })

    const stream = byId.get('water_stream')
    expect(stream?.type).toBe('line')
    expect(stream?.['source-layer']).toBe('water')
    expect(stream?.minzoom).toBe(14)
    expect(stream?.filter).toEqual(['==', ['get', 'kind'], 'stream'])
    expect(stream?.paint).toEqual({
      'line-color': '#bfdbfe',
      'line-width': 0.5
    })

    const waterIndex = layers.findIndex((layer) => layer.id === 'water')
    const streamIndex = layers.findIndex((layer) => layer.id === 'water_stream')
    const riverIndex = layers.findIndex((layer) => layer.id === 'water_river')
    const buildingsIndex = layers.findIndex((layer) => layer.id === 'buildings')
    expect(waterIndex).toBeLessThan(streamIndex)
    expect(streamIndex).toBeLessThan(riverIndex)
    expect(riverIndex).toBeLessThan(buildingsIndex)
  })

  it('adds exactly four symbol layers in priority order after roads', () => {
    const { layers } = buildStyle()
    const symbolLayers = layers.filter((layer) => layer.type === 'symbol')
    expect(symbolLayers.map((layer) => layer.id)).toEqual([
      'water_labels',
      'water_line_labels',
      'road_labels',
      'place_labels'
    ])
    const roadsIndex = layers.findIndex((layer) => layer.id === 'roads')
    const firstSymbolIndex = layers.findIndex((layer) => layer.type === 'symbol')
    expect(firstSymbolIndex).toBeGreaterThan(roadsIndex)
  })

  it('uses coalesce(name:he, name), single-element font stacks, and shared halo/overlap settings', () => {
    const { layers } = buildStyle()
    const symbolLayers = layers.filter((layer) => layer.type === 'symbol')
    const expectedFonts: Record<string, string[]> = {
      water_labels: ['Noto Sans Regular'],
      water_line_labels: ['Noto Sans Regular'],
      road_labels: ['Noto Sans Regular'],
      place_labels: ['Noto Sans Medium']
    }
    const expectedMinZoom: Record<string, number> = {
      water_labels: 4,
      water_line_labels: 10,
      road_labels: 12,
      place_labels: 6
    }
    for (const layer of symbolLayers) {
      const layout = layer.layout as Record<string, unknown>
      const paint = layer.paint as Record<string, unknown>
      expect(layer.source).toBe('pack')
      expect(layer.minzoom).toBe(expectedMinZoom[layer.id])
      expect(layout['text-field']).toEqual(['coalesce', ['get', 'name:he'], ['get', 'name']])
      expect(layout['text-font']).toEqual(expectedFonts[layer.id])
      expect(layout['text-allow-overlap']).toBe(false)
      expect(layout['text-padding']).toBe(4)
      expect(paint['text-halo-color']).toBe('#FFFFFF')
      expect(paint['text-halo-width']).toBe(1.5)
      expect(layout).not.toHaveProperty('text-direction')
    }
    expect(JSON.stringify(symbolLayers)).not.toContain('text-direction')
  })

  it('filters and sorts water labels against the verified pack schema', () => {
    const { byId } = buildStyle()
    const water = byId.get('water_labels')
    expect(water?.['source-layer']).toBe('water')
    expect(water?.filter).toEqual([
      'any',
      ['in', ['get', 'kind'], ['literal', ['sea', 'ocean', 'lake']]],
      [
        'all',
        ['==', ['get', 'kind'], 'water'],
        ['in', ['get', 'kind_detail'], ['literal', ['lake', 'sea', 'ocean']]]
      ]
    ])
    const waterLayout = water?.layout as Record<string, unknown>
    expect(waterLayout['symbol-sort-key']).toEqual(['coalesce', ['get', 'min_zoom'], 99])
    expect(waterLayout['text-anchor']).toBe('center')
    expect((water?.paint as Record<string, unknown>)['text-color']).toBe('#3b7ea0')

    const waterLine = byId.get('water_line_labels')
    expect(waterLine?.['source-layer']).toBe('water')
    expect(waterLine?.filter).toEqual(['==', ['get', 'kind'], 'river'])
    const waterLineLayout = waterLine?.layout as Record<string, unknown>
    expect(waterLineLayout['symbol-placement']).toBe('line')
    expect(waterLineLayout['text-rotation-alignment']).toBe('map')
    expect(waterLineLayout['text-pitch-alignment']).toBe('viewport')
    expect(waterLineLayout['symbol-sort-key']).toEqual(['coalesce', ['get', 'min_zoom'], 99])
    expect((waterLine?.paint as Record<string, unknown>)['text-color']).toBe('#3b7ea0')
  })

  it('filters roads by major kind, uses line placement, and sorts by direct min_zoom', () => {
    const { byId } = buildStyle()
    const roads = byId.get('road_labels')
    expect(roads?.['source-layer']).toBe('roads')
    expect(roads?.filter).toEqual([
      'in',
      ['get', 'kind'],
      ['literal', ['highway', 'major_road', 'medium_road', 'minor_road']]
    ])
    const layout = roads?.layout as Record<string, unknown>
    expect(layout['symbol-placement']).toBe('line')
    expect(layout['text-rotation-alignment']).toBe('map')
    expect(layout['text-pitch-alignment']).toBe('viewport')
    expect(layout['text-size']).toEqual(['interpolate', ['linear'], ['zoom'], 12, 10, 16, 14])
    expect(layout['symbol-sort-key']).toEqual(['coalesce', ['get', 'min_zoom'], 99])
    expect(layout).not.toHaveProperty('text-anchor')
    expect((roads?.paint as Record<string, unknown>)['text-color']).toBe('#333333')
  })

  it('filters places by major kind and sorts by direct sort_key', () => {
    const { byId } = buildStyle()
    const places = byId.get('place_labels')
    expect(places?.['source-layer']).toBe('places')
    expect(places?.filter).toEqual([
      'in',
      ['get', 'kind'],
      ['literal', ['country', 'region', 'locality', 'neighbourhood', 'macrohood', 'microhood']]
    ])
    const layout = places?.layout as Record<string, unknown>
    expect(layout['symbol-sort-key']).toEqual([
      'coalesce',
      ['get', 'sort_key'],
      ['get', 'min_zoom']
    ])
    expect(layout['text-anchor']).toBe('center')
    expect((places?.paint as Record<string, unknown>)['text-color']).toBe('#333333')
  })

  it('falls back to node bounds when header bounds are missing and clamps zoom range', () => {
    const style = buildProtomapsStyle({
      packId: PACK_ID,
      header: { minZoom: 20, maxZoom: 10, bounds: null },
      fallbackBounds: FALLBACK
    })
    const source = (style.sources as Record<string, Record<string, unknown>>).pack
    expect(source.bounds).toEqual([34.77, 32.08, 34.79, 32.09])
    expect(source.minzoom).toBe(20)
    expect(source.maxzoom).toBe(20)
  })
})
