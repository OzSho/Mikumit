export interface ReportExportPdfPayload {
  html: string
  suggestedName: string
}

export interface ReportExportJsonPayload {
  data: unknown
  suggestedName: string
}

export interface ReportExportResult {
  saved: boolean
  path?: string
  bytesWritten?: number
}

export interface ReportsApi {
  exportPdf(payload: ReportExportPdfPayload): Promise<ReportExportResult>
  exportJson(payload: ReportExportJsonPayload): Promise<ReportExportResult>
}
