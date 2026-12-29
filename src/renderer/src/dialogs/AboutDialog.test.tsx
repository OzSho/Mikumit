// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { OSM_COPYRIGHT_URL } from '../../../shared/attribution'
import { RELEASES_LATEST_URL, REPO_URL, repoBlobUrl } from '../../../shared/repoLinks'
import { he } from '../i18n/he'
import { useThemeStore } from '../theme/themeStore'

vi.mock('@mui/material/Dialog', () => ({
  default: ({ children }: { children?: ReactNode }) => <div>{children}</div>
}))

import { AboutDialog } from './AboutDialog'

describe('AboutDialog', () => {
  const html = renderToStaticMarkup(<AboutDialog open version="1.1.0" onClose={() => {}} />)

  it('shows the app version and MIT code licence with LICENSE links', () => {
    expect(html).toContain(he.about.title)
    expect(html).toContain(`${he.about.versionLine.split('{version}')[0]}<bdi>1.1.0</bdi>`)
    expect(html).toContain(he.about.codeLicense)
    expect(html).toContain(`href="${REPO_URL}"`)
    expect(html).toContain(`href="${repoBlobUrl('LICENSE')}"`)
  })

  it('states OSM ownership, ODbL, Protomaps, Natural Earth, and the release-asset pack', () => {
    expect(html).toContain(he.about.mapOsm)
    expect(html).toContain(he.about.mapOwnership)
    expect(html).toContain(he.about.mapProtomaps)
    expect(html).toContain(he.about.mapNaturalEarth)
    expect(html).toContain(he.about.mapPackAvailable.replace(/'/g, '&#x27;'))
    expect(html).toContain(`href="${OSM_COPYRIGHT_URL}"`)
    expect(html).toContain(`href="${RELEASES_LATEST_URL}"`)
    expect(html).toContain(he.about.downloadIsraelMap)
    expect(html).toContain(`href="${repoBlobUrl('LICENSES/ODbL-1.0.txt')}"`)
  })

  it('lists third-party licences, full notices, user-data statement, and close button', () => {
    for (const line of he.about.libraries) {
      expect(html).toContain(line)
    }
    expect(html).toContain(he.about.librariesFull)
    expect(html).toContain(`href="${repoBlobUrl('THIRD_PARTY_NOTICES.md')}"`)
    expect(html).toContain(he.about.userData)
    expect(html).toContain(he.about.close)
  })

  it('opens external links in a new window that the main process routes to the system browser', () => {
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="noopener noreferrer"')
  })

  it('shows the light logo lockup with a Hebrew alt in light theme', () => {
    useThemeStore.setState({ mode: 'light', resolved: 'light' })
    const lightHtml = renderToStaticMarkup(<AboutDialog open version="1.1.0" onClose={() => {}} />)
    expect(lightHtml).toContain('src="./logo-light.png"')
    expect(lightHtml).toContain(`alt="${he.about.logoAlt}"`)
  })

  it('shows the dark logo lockup in dark theme', () => {
    useThemeStore.setState({ mode: 'dark', resolved: 'dark' })
    const container = document.createElement('div')
    const root = createRoot(container)
    flushSync(() => root.render(<AboutDialog open version="1.1.0" onClose={() => {}} />))
    expect(container.innerHTML).toContain('src="./logo-dark.png"')
    expect(container.innerHTML).toContain(`alt="${he.about.logoAlt}"`)
    root.unmount()
    useThemeStore.setState({ mode: 'light', resolved: 'light' })
  })
})
