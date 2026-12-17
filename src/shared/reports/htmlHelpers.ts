import type { ISODateTime } from '../domain/types'
import { escapeHtml } from './escapeHtml'
import { formatReportDateTime } from './format'
import { reportStrings } from './reportStrings'
import { REPORT_CSS } from './styles'

export interface ReportDocumentOptions {
  title: string
  projectName: string
  exportedAt: ISODateTime
  schemaVersion: number
  bodyHtml: string
}

export function renderReportDocument(options: ReportDocumentOptions): string {
  const title = escapeHtml(options.title)
  const projectName = escapeHtml(options.projectName)
  const exportedAt = escapeHtml(formatReportDateTime(options.exportedAt))
  const schemaVersion = escapeHtml(String(options.schemaVersion))

  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:">
<title>${title}</title>
<style>${REPORT_CSS}</style>
</head>
<body>
<header class="report-header">
<h1>${title}</h1>
<div class="report-meta">
<span>${escapeHtml(reportStrings.header.projectName)}: ${projectName}</span>
<span>${escapeHtml(reportStrings.header.exportedAt)}: ${exportedAt}</span>
</div>
</header>
<main>
${options.bodyHtml}
</main>
<footer class="report-footer">
<span>${escapeHtml(reportStrings.footer.schemaVersion)}: ${schemaVersion}</span>
<span>${escapeHtml(reportStrings.footer.producedBy)}</span>
</footer>
</body>
</html>`
}

export function renderSection(title: string, bodyHtml: string): string {
  return `<section class="report-section">
<h2>${escapeHtml(title)}</h2>
${bodyHtml}
</section>`
}

export function renderDefinitionList(items: Array<[label: string, value: string]>): string {
  const entries = items
    .map(
      ([label, value]) =>
        `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`
    )
    .join('')
  return `<dl class="report-dl">${entries}</dl>`
}

export interface ReportTableOptions {
  columns: string[]
  rows: string[][]
  emptyText: string
}

export function renderReportTable(options: ReportTableOptions): string {
  if (options.rows.length === 0) {
    return `<p class="report-empty">${escapeHtml(options.emptyText)}</p>`
  }

  const head = options.columns
    .map((column) => `<th scope="col">${escapeHtml(column)}</th>`)
    .join('')
  const body = options.rows
    .map((row) => {
      const cells = row
        .map((cell) => `<td dir="auto">${escapeHtml(cell)}</td>`)
        .join('')
      return `<tr>${cells}</tr>`
    })
    .join('\n')
  return `<table class="report-table">
<thead><tr>${head}</tr></thead>
<tbody>
${body}
</tbody>
</table>`
}

export function renderUtilizationBar(percent: number, overCapacity: boolean): string {
  const clamped = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0
  const fillClass = overCapacity
    ? 'utilization-bar-fill utilization-bar-fill-over'
    : 'utilization-bar-fill'
  return `<div class="utilization-bar"><div class="${fillClass}" style="width:${clamped}%"></div></div>`
}

export function renderWarning(text: string): string {
  return `<p class="report-warning">${escapeHtml(text)}</p>`
}

export function renderNote(text: string): string {
  return `<p class="report-note">${escapeHtml(text)}</p>`
}
