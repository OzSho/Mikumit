import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { he } from '../i18n/he'
import { formatBidiTemplate } from '../ui/bidi'

vi.mock('@mui/material/Dialog', () => ({
  default: ({ children }: { children?: ReactNode }) => <div>{children}</div>
}))

import { CustomPolygonShelterDialog } from './CustomPolygonShelterDialog'

describe('CustomPolygonShelterDialog (M11)', () => {
  it('shows the polygon area, derived capacity, and prefilled capacity', () => {
    const html = renderToStaticMarkup(
      <CustomPolygonShelterDialog
        open
        areaM2={100}
        derivedCapacity={400}
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    )

    expect(html).toContain(he.map.customPolygon.title)
    expect(html).toContain(he.map.customPolygon.area)
    expect(html).toContain('100')
    expect(html).toContain(he.map.customPolygon.derivedCapacity)
    expect(html).toContain('400')
    expect(html).toContain(he.map.customPolygon.capacity)
    expect(html).toContain(he.map.customPolygon.confirm)
    expect(html).toContain(he.forms.common.cancel)
    expect(html).not.toContain(he.map.customPolygon.invalidCapacity.slice(0, 10))
  })

  it('shows a validation message when capacity is initially invalid', () => {
    const html = renderToStaticMarkup(
      <CustomPolygonShelterDialog
        open
        areaM2={4}
        derivedCapacity={0}
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    )

    expect(html).toContain(formatBidiTemplate(he.map.customPolygon.invalidCapacity, { max: 0 }))
  })
})
