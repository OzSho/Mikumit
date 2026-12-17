import type { ID, ProjectData } from '../../../shared/domain/types'
import type { ExportProjectFolderResult } from '../../../shared/import/importApi'
import {
  buildGroupReport,
  buildProjectReport,
  buildShelterReport,
  buildSituationReport,
  buildZoneReport,
  withReportExtension,
  type ReportExportResult,
  type ReportKind
} from '../../../shared/reports'
import { he } from '../i18n/he'

export type ReportType = ReportKind

export interface ReportTarget {
  reportType: ReportType
  entityId?: ID
}

export interface BuiltReport {
  reportType: ReportType
  json: unknown
  html: string
  filenameBase: string
  canPdf: boolean
}

function isReportDomainError(error: unknown): boolean {
  return (
    error instanceof RangeError &&
    typeof error.message === 'string' &&
    error.message.startsWith('reports.')
  )
}

export function buildReport(
  project: ProjectData,
  target: ReportTarget,
  now: Date = new Date()
): BuiltReport | null {
  if (target.reportType === 'project') {
    const bundle = buildProjectReport(project, now)
    return {
      reportType: 'project',
      json: bundle.json,
      html: bundle.html,
      filenameBase: bundle.filenameBase,
      canPdf: false
    }
  }

  if (target.entityId === undefined || target.entityId === '') return null

  try {
    if (target.reportType === 'shelter') {
      const bundle = buildShelterReport(project, target.entityId, now)
      return {
        reportType: 'shelter',
        json: bundle.json,
        html: bundle.html,
        filenameBase: bundle.filenameBase,
        canPdf: true
      }
    }
    if (target.reportType === 'group') {
      const bundle = buildGroupReport(project, target.entityId, now)
      return {
        reportType: 'group',
        json: bundle.json,
        html: bundle.html,
        filenameBase: bundle.filenameBase,
        canPdf: true
      }
    }
    if (target.reportType === 'zone') {
      const bundle = buildZoneReport(project, target.entityId, now)
      return {
        reportType: 'zone',
        json: bundle.json,
        html: bundle.html,
        filenameBase: bundle.filenameBase,
        canPdf: true
      }
    }
    if (target.reportType === 'situation') {
      const bundle = buildSituationReport(project, target.entityId, now)
      return {
        reportType: 'situation',
        json: bundle.json,
        html: bundle.html,
        filenameBase: bundle.filenameBase,
        canPdf: true
      }
    }
  } catch (error) {
    if (isReportDomainError(error)) return null
    throw error
  }
  return null
}

export function suggestedExportName(
  filenameBase: string,
  ext: 'pdf' | 'json'
): string {
  return withReportExtension(filenameBase, ext)
}

function filenameFromPath(path: string): string {
  const parts = path.split(/[\\/]/)
  return parts[parts.length - 1] ?? ''
}

export function formatSavedSnackbar(result: ReportExportResult): string {
  if (result.path !== undefined && result.path.length > 0) {
    const filename = filenameFromPath(result.path)
    if (filename.length > 0) {
      return `${he.reports.savedSuccess}: ${filename}`
    }
  }
  return he.reports.savedSimple
}

export function formatErrorSnackbar(message: string): string {
  return he.reports.saveError.replace('{message}', message)
}

export interface ExportFolderSnackbarMessage {
  severity: 'success' | 'error'
  message: string
}

export function formatExportProjectFolderSnackbar(
  result: ExportProjectFolderResult
): ExportFolderSnackbarMessage | null {
  if (result.saved) {
    return {
      severity: 'success',
      message: he.reports.exportFolderSuccess.replace('{path}', result.folderPath)
    }
  }
  if (result.error !== undefined) {
    return {
      severity: 'error',
      message: he.reports.exportFolderError.replace('{message}', result.error)
    }
  }
  return null
}

export function formatExportProjectFolderError(error: unknown): ExportFolderSnackbarMessage {
  return {
    severity: 'error',
    message: he.reports.exportFolderError.replace(
      '{message}',
      error instanceof Error ? error.message : String(error)
    )
  }
}
