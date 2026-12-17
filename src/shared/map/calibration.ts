import { distance, pixelsPerMeterFromCalibration, pxToMeters } from '../domain/geometry'
import type { Point2D } from '../domain/types'

export const MIN_CALIBRATION_METERS = 0.01

export interface CalibrationPreview {
  pixelDistance: number
  meters: number
  pixelsPerMeter: number
  mmPerPixel: number
}

export function parseCalibrationMeters(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const value = Number(trimmed)
  if (!Number.isFinite(value) || value < MIN_CALIBRATION_METERS) return null
  return value
}

export function buildCalibrationPreview(
  pointA: Point2D,
  pointB: Point2D,
  meters: number
): CalibrationPreview | null {
  if (!Number.isFinite(meters) || meters < MIN_CALIBRATION_METERS) return null
  try {
    const pixelsPerMeter = pixelsPerMeterFromCalibration(pointA, pointB, meters)
    const pixelDistance = distance(pointA, pointB)
    const mmPerPixel = pxToMeters({ x: 1, y: 0 }, pixelsPerMeter).x * 1000
    return { pixelDistance, meters, pixelsPerMeter, mmPerPixel }
  } catch {
    return null
  }
}
