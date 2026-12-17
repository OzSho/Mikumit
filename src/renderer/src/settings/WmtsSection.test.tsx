import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { he } from '../i18n/he'
import { WmtsSection } from './WmtsSection'
import { WmtsPreview } from './WmtsPreview'

describe('WmtsSection (M12)', () => {
  it('renders the Hebrew WMTS fields, token warning, defaults and actions', () => {
    const html = renderToStaticMarkup(<WmtsSection />)
    const s = he.settings.wmts

    expect(html).toContain(s.heading)
    expect(html).toContain(s.serverUrl)
    expect(html).toContain(s.layer)
    expect(html).toContain(s.token)
    expect(html).toContain(s.tokenWarning)
    expect(html).toContain(s.lat)
    expect(html).toContain(s.lng)
    expect(html).toContain(s.zoom)
    expect(html).toContain('value="32.0853"')
    expect(html).toContain('value="34.7818"')
    expect(html).toContain('value="9"')
    expect(html).toContain(s.test)
    expect(html).toContain(s.save)
    expect(html).toContain(s.copyUrl)
    expect(html).toContain(s.urlLabel)
    expect(html).toContain(s.statusIdle)
    expect(html).toContain(s.previewEmpty.replace(/"/g, '&quot;'))
  })

  it('masks the token field by default and shows a show toggle', () => {
    const html = renderToStaticMarkup(<WmtsSection />)
    expect(html).toContain('type="password"')
    expect(html).toContain(he.settings.wmts.showToken)
  })

  it('has no mode gating and no fetch/XHR/canvas usage', () => {
    const html = renderToStaticMarkup(<WmtsSection />)
    expect(html).toContain('wmts-section')
    expect(html).not.toMatch(/mode/i)
    const source = WmtsSection.toString()
    expect(source).not.toMatch(/fetch\s*\(|XMLHttpRequest|<canvas/)
  })
})

describe('WmtsPreview (M12)', () => {
  it('shows the placeholder when there is no tile source', () => {
    const html = renderToStaticMarkup(
      <WmtsPreview
        src={null}
        attempt={0}
        alt="alt"
        placeholder="empty"
        onLoad={() => {}}
        onError={() => {}}
      />
    )
    expect(html).toContain('empty')
    expect(html).not.toContain('<img')
  })

  it('renders a single 256x256 img element for a tile', () => {
    const html = renderToStaticMarkup(
      <WmtsPreview
        src="https://example.test/tile.png"
        attempt={1}
        alt="alt"
        placeholder="empty"
        onLoad={() => {}}
        onError={() => {}}
      />
    )
    expect(html.match(/<img/g)?.length).toBe(1)
    expect(html).toContain('width="256"')
    expect(html).toContain('height="256"')
    expect(html).toContain('src="https://example.test/tile.png"')
  })
})
