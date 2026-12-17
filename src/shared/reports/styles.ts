import { HEEBO_FONT_FACES_400 } from './assets/heeboFont'

function fontFaces(): string {
  return HEEBO_FONT_FACES_400.map(
    (face) =>
      `@font-face{font-family:'Heebo';src:url(data:font/woff2;base64,${face.base64}) format('woff2');font-weight:normal;font-style:normal;unicode-range:${face.unicodeRange};}`
  ).join('\n')
}

/**
 * All report styles live in the report HTML itself (D077) so the preview
 * iframe and the exported PDF render identically.
 */
export const REPORT_CSS = `
${fontFaces()}
@page { size: A4; margin: 15mm; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body {
  margin: 0;
  padding: 0;
  direction: rtl;
  font-family: 'Heebo', sans-serif;
  font-size: 11pt;
  line-height: 1.45;
  color: #1f2937;
  background: #ffffff;
}
.report-header {
  border-bottom: 2px solid #334155;
  padding-bottom: 8px;
  margin-bottom: 16px;
}
.report-header h1 {
  margin: 0 0 4px;
  font-size: 18pt;
  font-weight: 700;
}
.report-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  font-size: 9.5pt;
  color: #475569;
}
.report-section {
  margin: 0 0 16px;
  break-inside: avoid;
  page-break-inside: avoid;
}
.report-section h2 {
  margin: 0 0 8px;
  padding-bottom: 3px;
  border-bottom: 1px solid #cbd5e1;
  font-size: 13pt;
  font-weight: 700;
}
.report-dl {
  display: grid;
  grid-template-columns: minmax(120px, 34%) 1fr;
  gap: 4px 12px;
  margin: 0;
}
.report-dl dt {
  color: #475569;
  font-weight: 500;
}
.report-dl dd {
  margin: 0;
}
.report-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 10pt;
}
.report-table th,
.report-table td {
  border: 1px solid #cbd5e1;
  padding: 4px 6px;
  text-align: start;
  vertical-align: top;
}
.report-table th {
  background: #f1f5f9;
  font-weight: 700;
}
.report-table tr {
  break-inside: avoid;
  page-break-inside: avoid;
}
.report-empty {
  margin: 4px 0 0;
  color: #64748b;
}
.utilization-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 4px;
}
.utilization-bar {
  width: 100%;
  height: 12px;
  border: 1px solid #94a3b8;
  border-radius: 3px;
  background: #f1f5f9;
  overflow: hidden;
  margin-bottom: 6px;
}
.utilization-bar-fill {
  height: 100%;
  background-color: #2e7d32;
}
.utilization-bar-fill-over {
  background-color: #c62828;
}
.report-warning {
  margin: 4px 0 0;
  padding: 4px 8px;
  border: 1px solid #c62828;
  background: #fdecea;
  color: #8e1b1b;
  font-weight: 700;
}
.report-note {
  margin: 4px 0 0;
  color: #475569;
}
.report-footer {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-top: 20px;
  padding-top: 6px;
  border-top: 1px solid #cbd5e1;
  font-size: 8.5pt;
  color: #64748b;
}
@media screen {
  body {
    padding: 15mm;
    max-width: 210mm;
    margin: 0 auto;
  }
}
@media print {
  body {
    padding: 0;
  }
  .report-header,
  .report-section,
  .report-table tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .report-table thead {
    display: table-header-group;
  }
}
`
