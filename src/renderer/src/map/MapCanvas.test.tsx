import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { MapNode } from '../../../shared/domain/types'
import { he } from '../i18n/he'
import { formatBidiTemplate } from '../ui/bidi'
import { MapCanvas } from './MapCanvas'

const SRC = 'maps/123e4567-e89b-12d3-a456-426614174000.png'

const node: MapNode = {
  id: 'node-1',
  parentId: null,
  name: 'מפה',
  kind: 'place',
  depth: 0,
  image: { src: SRC, widthPx: 100, heightPx: 80 },
  calibration: { pixelsPerMeter: 10 }
}

function renderCanvas(imageMissing: boolean): string {
  return renderToStaticMarkup(
    <MapCanvas
      node={node}
      imageUrl={null}
      imageMissing={imageMissing}
      paneSize={{ width: 800, height: 600 }}
      viewport={{ tx: 0, ty: 0, scale: 10 }}
      toolKind="pan"
      onViewportChange={() => {}}
    />
  )
}

describe('MapCanvas missing image placeholder', () => {
  it('renders a gray placeholder with the missing-image text in the node bounds', () => {
    const html = renderCanvas(true)

    expect(html).toContain('map-missing-image-placeholder')
    expect(html).toContain(formatBidiTemplate(he.map.missingImage, { src: SRC }))
    expect(html).toContain('fill="#e2e8f0"')
  })

  it('does not render the placeholder when the image is not marked missing', () => {
    const html = renderCanvas(false)

    expect(html).not.toContain('map-missing-image-placeholder')
    expect(html).not.toContain(formatBidiTemplate(he.map.missingImage, { src: SRC }))
  })
})

describe('MapCanvas vector mode', () => {
  const vectorNode: MapNode = {
    id: 'vec-1',
    parentId: null,
    name: 'מפה וקטורית',
    kind: 'place',
    depth: 0,
    vector: {
      packId: '123e4567-e89b-12d3-a456-426614174000',
      bounds: { north: 32.09, south: 32.08, east: 34.79, west: 34.77 }
    }
  }

  it('renders a transparent overlay with bounds dim mask and border, without image placeholder', () => {
    const html = renderToStaticMarkup(
      <MapCanvas
        node={vectorNode}
        vectorMode
        imageUrl={null}
        paneSize={{ width: 800, height: 600 }}
        viewport={{ tx: 100, ty: 50, scale: 2 }}
        toolKind="pan"
        onViewportChange={() => {}}
      />
    )
    expect(html).toContain('map-svg-vector')
    expect(html).toContain('pointer-events:none')
    expect(html).toContain('fill-rule="evenodd"')
    expect(html).toContain('rgba(15, 23, 42, 0.35)')
    expect(html).not.toContain('map-missing-image-placeholder')
  })
})
