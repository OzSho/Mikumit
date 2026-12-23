import type { StyleSpecification } from '@maplibre/maplibre-gl-style-spec'
import type { PackHeaderInfo } from '../../data/vectorPacksTypes'
import type { VectorBounds } from './geoFrame'
import { GLYPH_URL_TEMPLATE } from './glyphConfig'

export interface VectorStyleOptions {
  packId: string
  header: Pick<PackHeaderInfo, 'minZoom' | 'maxZoom' | 'bounds'>
  fallbackBounds: VectorBounds
}

/**
 * Offline style for Protomaps-schema vector tiles with bundled SDF glyphs.
 * No sprites, no network, no runtime glyph download (glyphs are served through
 * the mikumit-glyphs protocol from resources/glyphs).
 */
export function buildProtomapsStyle(options: VectorStyleOptions): StyleSpecification {
  const bounds = options.header.bounds ?? options.fallbackBounds
  const minZoom = Math.max(0, Math.min(24, options.header.minZoom))
  const maxZoom = Math.max(minZoom, Math.min(24, options.header.maxZoom))
  return {
    version: 8,
    glyphs: GLYPH_URL_TEMPLATE,
    sources: {
      pack: {
        type: 'vector',
        tiles: [`mikumit-tiles://${options.packId}/{z}/{x}/{y}`],
        minzoom: minZoom,
        maxzoom: maxZoom,
        bounds: [bounds.west, bounds.south, bounds.east, bounds.north]
      }
    },
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: { 'background-color': '#f8fafc' }
      },
      {
        id: 'earth',
        type: 'fill',
        source: 'pack',
        'source-layer': 'earth',
        paint: { 'fill-color': '#f1f5f9' }
      },
      {
        id: 'landuse',
        type: 'fill',
        source: 'pack',
        'source-layer': 'landuse',
        paint: { 'fill-color': '#e2e8f0' }
      },
      {
        id: 'water',
        type: 'fill',
        source: 'pack',
        'source-layer': 'water',
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: { 'fill-color': '#bfdbfe' }
      },
      {
        id: 'water_stream',
        type: 'line',
        source: 'pack',
        'source-layer': 'water',
        minzoom: 14,
        filter: ['==', ['get', 'kind'], 'stream'],
        paint: {
          'line-color': '#bfdbfe',
          'line-width': 0.5
        }
      },
      {
        id: 'water_river',
        type: 'line',
        source: 'pack',
        'source-layer': 'water',
        minzoom: 9,
        filter: ['==', ['get', 'kind'], 'river'],
        paint: {
          'line-color': '#bfdbfe',
          'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 9, 0, 9.5, 1, 18, 12]
        }
      },
      {
        id: 'buildings',
        type: 'fill',
        source: 'pack',
        'source-layer': 'buildings',
        paint: {
          'fill-color': '#cbd5e1',
          'fill-outline-color': '#94a3b8'
        }
      },
      {
        id: 'roads',
        type: 'line',
        source: 'pack',
        'source-layer': 'roads',
        layout: {
          'line-cap': 'round',
          'line-join': 'round'
        },
        paint: {
          'line-color': '#64748b',
          'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 12, 0.5, 18, 6]
        }
      },
      {
        id: 'water_labels',
        type: 'symbol',
        source: 'pack',
        'source-layer': 'water',
        minzoom: 4,
        filter: [
          'any',
          ['in', ['get', 'kind'], ['literal', ['sea', 'ocean', 'lake']]],
          [
            'all',
            ['==', ['get', 'kind'], 'water'],
            ['in', ['get', 'kind_detail'], ['literal', ['lake', 'sea', 'ocean']]]
          ]
        ],
        layout: {
          'text-field': ['coalesce', ['get', 'name:he'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 4, 10, 10, 12, 14, 14],
          'text-anchor': 'center',
          'text-max-width': 8,
          'text-allow-overlap': false,
          'text-padding': 4,
          'symbol-sort-key': ['coalesce', ['get', 'min_zoom'], 99]
        },
        paint: {
          'text-color': '#3b7ea0',
          'text-halo-color': '#FFFFFF',
          'text-halo-width': 1.5
        }
      },
      {
        id: 'water_line_labels',
        type: 'symbol',
        source: 'pack',
        'source-layer': 'water',
        minzoom: 10,
        filter: ['==', ['get', 'kind'], 'river'],
        layout: {
          'text-field': ['coalesce', ['get', 'name:he'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 10, 10, 14, 12],
          'symbol-placement': 'line',
          'text-rotation-alignment': 'map',
          'text-pitch-alignment': 'viewport',
          'text-allow-overlap': false,
          'text-padding': 4,
          'symbol-sort-key': ['coalesce', ['get', 'min_zoom'], 99]
        },
        paint: {
          'text-color': '#3b7ea0',
          'text-halo-color': '#FFFFFF',
          'text-halo-width': 1.5
        }
      },
      {
        id: 'road_labels',
        type: 'symbol',
        source: 'pack',
        'source-layer': 'roads',
        minzoom: 12,
        filter: [
          'in',
          ['get', 'kind'],
          ['literal', ['highway', 'major_road', 'medium_road', 'minor_road']]
        ],
        layout: {
          'text-field': ['coalesce', ['get', 'name:he'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 12, 10, 16, 14],
          'symbol-placement': 'line',
          'text-rotation-alignment': 'map',
          'text-pitch-alignment': 'viewport',
          'text-allow-overlap': false,
          'text-padding': 4,
          'symbol-sort-key': ['coalesce', ['get', 'min_zoom'], 99]
        },
        paint: {
          'text-color': '#333333',
          'text-halo-color': '#FFFFFF',
          'text-halo-width': 1.5
        }
      },
      {
        id: 'place_labels',
        type: 'symbol',
        source: 'pack',
        'source-layer': 'places',
        minzoom: 6,
        filter: [
          'in',
          ['get', 'kind'],
          ['literal', ['country', 'region', 'locality', 'neighbourhood', 'macrohood', 'microhood']]
        ],
        layout: {
          'text-field': ['coalesce', ['get', 'name:he'], ['get', 'name']],
          'text-font': ['Noto Sans Medium'],
          'text-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            8,
            ['match', ['get', 'kind'], ['locality'], 10, ['country', 'region'], 12, 9],
            12,
            ['match', ['get', 'kind'], ['locality'], 14, ['country', 'region'], 15, 12],
            16,
            ['match', ['get', 'kind'], ['locality'], 18, ['country', 'region'], 19, 14]
          ],
          'text-anchor': 'center',
          'text-max-width': 9,
          'text-allow-overlap': false,
          'text-padding': 4,
          'symbol-sort-key': ['coalesce', ['get', 'sort_key'], ['get', 'min_zoom']]
        },
        paint: {
          'text-color': '#333333',
          'text-halo-color': '#FFFFFF',
          'text-halo-width': 1.5
        }
      }
    ]
  }
}
