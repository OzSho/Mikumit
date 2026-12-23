import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { OSM_COPYRIGHT_URL } from '../../../shared/attribution'
import { RELEASES_LATEST_URL, REPO_URL, repoBlobUrl } from '../../../shared/repoLinks'
import { he } from '../i18n/he'

vi.mock('@mui/material/Dialog', () => ({
  default: ({ children }: { children?: ReactNode }) => <div>{children}</div>
}))

import { AboutDialog } from './AboutDialog'

describe('AboutDialog', () => {
  const html = renderToStaticMarkup(<AboutDialog open version="1.1.0" onClose={() => {}} />)

  it('shows the app version and MIT code licence with LICENSE links', () => {
    expect(html).toContain(he.about.title)
    expect(html).toContain(he.about.versionLine.replace('{version}', '1.1.0'))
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
})
