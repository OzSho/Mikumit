import type { AlertSource, RadiusComputation } from './types'

const WARNING_OVERRIDE_CLAMPED = 'radius.overrideClamped'
const ERROR_INVALID_OVERRIDE = 'radius.invalidOverride'

export function defaultRadiusMeters(
  alertSeconds: number,
  walkSpeedMps: number,
  safetyFactor: number
): number {
  if (
    !Number.isFinite(alertSeconds) ||
    !Number.isFinite(walkSpeedMps) ||
    !Number.isFinite(safetyFactor) ||
    alertSeconds <= 0 ||
    walkSpeedMps <= 0 ||
    safetyFactor <= 0
  ) {
    return 0
  }

  const radius = alertSeconds * walkSpeedMps * safetyFactor
  return Number.isFinite(radius) ? radius : 0
}

export function resolveRadius(input: {
  alertSeconds: number
  alertSource: AlertSource
  manualOverrideMeters?: number
  settings: { walkSpeedMps: number; safetyFactor: number }
}): RadiusComputation {
  const defaultRadius = defaultRadiusMeters(
    input.alertSeconds,
    input.settings.walkSpeedMps,
    input.settings.safetyFactor
  )

  if (input.manualOverrideMeters === undefined) {
    return {
      defaultRadiusMeters: defaultRadius,
      effectiveRadiusMeters: defaultRadius,
      clamped: false
    }
  }

  const override = input.manualOverrideMeters
  if (!Number.isFinite(override) || override <= 0) {
    throw new RangeError(ERROR_INVALID_OVERRIDE)
  }

  if (override > defaultRadius) {
    return {
      defaultRadiusMeters: defaultRadius,
      effectiveRadiusMeters: defaultRadius,
      clamped: true,
      warning: WARNING_OVERRIDE_CLAMPED
    }
  }

  return {
    defaultRadiusMeters: defaultRadius,
    effectiveRadiusMeters: override,
    clamped: false
  }
}
