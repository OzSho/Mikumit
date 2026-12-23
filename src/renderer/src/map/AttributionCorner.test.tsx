import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { OSM_ATTRIBUTION_TEXT, OSM_COPYRIGHT_URL } from '../../../shared/attribution'
import { AttributionCorner } from './AttributionCorner'

describe('AttributionCorner', () => {
  const html = renderToStaticMarkup(<AttributionCorner />)

  it('renders the exact ODbL attribution phrase', () => {
    expect(html).toContain(OSM_ATTRIBUTION_TEXT)
    expect(OSM_ATTRIBUTION_TEXT).toBe('© OpenStreetMap contributors')
  })

  it('links to the OpenStreetMap copyright page in a new window', () => {
    expect(html).toContain(`href="${OSM_COPYRIGHT_URL}"`)
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="noopener noreferrer"')
  })

  it('keeps the overlay attributes for persistent legible attribution', () => {
    expect(html).toContain('class="vector-attribution"')
    expect(html).toContain('dir="ltr"')
  })
})
