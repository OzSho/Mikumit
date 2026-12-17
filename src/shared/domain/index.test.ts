import { describe, expect, it } from 'vitest'
import * as domain from './index'

describe('domain index', () => {
  it('exports every domain function', () => {
    const functions = [
      domain.capacityFromArea,
      domain.areaFromCapacity,
      domain.resolveShelterCapacity,
      domain.defaultRadiusMeters,
      domain.resolveRadius,
      domain.normalizeWindow,
      domain.windowsOverlap,
      domain.activeCountAtMinute,
      domain.peakConcurrency,
      domain.bucketProfile,
      domain.freeSlots,
      domain.shelterUtilization,
      domain.pointInPolygon,
      domain.pointInRadius,
      domain.zoneMetrics,
      domain.uncoveredGroups,
      domain.distance,
      domain.pixelsPerMeterFromCalibration,
      domain.pxToMeters,
      domain.metersToPx
    ]

    for (const fn of functions) {
      expect(typeof fn).toBe('function')
    }
  })

  it('re-exports domain constants', () => {
    expect(domain.SCHEMA_VERSION).toBe(1)
    expect(domain.DOMAIN_DEFAULTS.walkSpeedMps).toBe(1.3)
    expect(domain.DOMAIN_DEFAULTS.safetyFactor).toBe(0.8)
    expect(domain.DOMAIN_DEFAULTS.defaultM2PerPerson).toBe(0.25)
  })

  it('works through the public index import', () => {
    expect(domain.capacityFromArea(20, 0.25)).toBe(80)
    expect(domain.defaultRadiusMeters(90, 1.3, 0.8)).toBeCloseTo(93.6)
    expect(domain.normalizeWindow({ startMinute: 480, endMinute: 600 })).toEqual([
      { startMinute: 480, endMinute: 600 }
    ])
    expect(
      domain.pointInPolygon({ x: 50, y: 50 }, [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 }
      ])
    ).toBe(true)
    expect(domain.metersToPx({ x: 10, y: 20 }, 10)).toEqual({ x: 100, y: 200 })
  })
})
