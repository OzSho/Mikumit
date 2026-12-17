import type { Point2D } from './types'

const ERROR_INVALID_CALIBRATION = 'geometry.invalidCalibration'
const ERROR_INVALID_SCALE = 'geometry.invalidPixelsPerMeter'

export function distance(a: Point2D, b: Point2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function pixelsPerMeterFromCalibration(
  p1: Point2D,
  p2: Point2D,
  realMeters: number
): number {
  if (!isFinitePoint(p1) || !isFinitePoint(p2)) {
    throw new RangeError(ERROR_INVALID_CALIBRATION)
  }
  if (!Number.isFinite(realMeters) || realMeters <= 0) {
    throw new RangeError(ERROR_INVALID_CALIBRATION)
  }

  const pixelDistance = distance(p1, p2)
  if (!Number.isFinite(pixelDistance) || pixelDistance <= 0) {
    throw new RangeError(ERROR_INVALID_CALIBRATION)
  }

  const pixelsPerMeter = pixelDistance / realMeters
  if (!Number.isFinite(pixelsPerMeter) || pixelsPerMeter <= 0) {
    throw new RangeError(ERROR_INVALID_CALIBRATION)
  }
  return pixelsPerMeter
}

export function pxToMeters(point: Point2D, pixelsPerMeter: number): Point2D {
  assertValidScale(pixelsPerMeter)
  return {
    x: point.x / pixelsPerMeter,
    y: point.y / pixelsPerMeter
  }
}

export function metersToPx(point: Point2D, pixelsPerMeter: number): Point2D {
  assertValidScale(pixelsPerMeter)
  return {
    x: point.x * pixelsPerMeter,
    y: point.y * pixelsPerMeter
  }
}

function isFinitePoint(point: Point2D): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y)
}

function assertValidScale(pixelsPerMeter: number): void {
  if (!Number.isFinite(pixelsPerMeter) || pixelsPerMeter <= 0) {
    throw new RangeError(ERROR_INVALID_SCALE)
  }
}
