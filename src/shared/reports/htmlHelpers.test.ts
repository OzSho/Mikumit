import { describe, expect, it } from 'vitest'
import { REPORT_FORMAT_VERSION } from './reportTypes'
import {
  renderDefinitionList,
  renderReportDocument,
  renderReportTable,
  renderSection,
  renderUtilizationBar,
  renderWarning
} from './htmlHelpers'

describe('renderReportDocument', () => {
  it('renders RTL Hebrew shell with escaped header and footer', () => {
    const html = renderReportDocument({
      title: 'דוח <מקלט>',
      projectName: 'a & b',
      exportedAt: '2026-06-16T10:30:00.000Z',
      schemaVersion: REPORT_FORMAT_VERSION,
      bodyHtml: '<section>body</section>'
    })

    expect(html).toContain('<html lang="he" dir="rtl">')
    expect(html).toContain('@page { size: A4; margin: 15mm; }')
    expect(html).toContain('דוח &lt;מקלט&gt;')
    expect(html).toContain('a &amp; b')
    expect(html).toContain('הופק על ידי Shelter Manager')
    expect(html).toContain('גרסת סכימה: 1')
    expect(html).toContain("default-src 'none'")
    expect(html).toContain('<style>')
  })
})

describe('renderSection / renderDefinitionList', () => {
  it('escapes section titles and definition labels/values', () => {
    const html =
      renderSection('כותרת <x>', renderDefinitionList([['תווית &', 'ערך "מצוטט"']]))
    expect(html).toContain('כותרת &lt;x&gt;')
    expect(html).toContain('תווית &amp;')
    expect(html).toContain('ערך &quot;מצוטט&quot;')
  })
})

describe('renderReportTable', () => {
  it('renders escaped headers and cells', () => {
    const html = renderReportTable({
      columns: ['קבוצה', 'כמות'],
      rows: [['<script>alert(1)</script>', '10']],
      emptyText: 'אין'
    })
    expect(html).toContain('<th scope="col">קבוצה</th>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('<td dir="auto">10</td>')
  })

  it('renders the escaped empty state when there are no rows', () => {
    const html = renderReportTable({
      columns: ['א'],
      rows: [],
      emptyText: 'ריק <b>'
    })
    expect(html).toContain('ריק &lt;b&gt;')
    expect(html).not.toContain('<table')
  })
})

describe('renderUtilizationBar / renderWarning', () => {
  it('clamps bar width and marks over-capacity', () => {
    expect(renderUtilizationBar(150, true)).toContain('style="width:100%"')
    expect(renderUtilizationBar(150, true)).toContain('utilization-bar-fill-over')
    expect(renderUtilizationBar(-5, false)).toContain('style="width:0%"')
    expect(renderUtilizationBar(-5, false)).not.toContain('utilization-bar-fill-over')
  })

  it('escapes warning text', () => {
    expect(renderWarning('<b>אזהרה</b>')).toContain('&lt;b&gt;אזהרה&lt;/b&gt;')
  })
})
