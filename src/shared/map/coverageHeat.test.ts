import { describe, expect, it } from 'vitest'
import { coverageHeatColor } from './coverageHeat'

describe('coverageHeatColor', () => {
  it('maps coverage percentages to the required heat bands', () => {
    expect(coverageHeatColor(0)).toBe('#c62828')
    expect(coverageHeatColor(24.999)).toBe('#c62828')
    expect(coverageHeatColor(25)).toBe('#ef6c00')
    expect(coverageHeatColor(49.999)).toBe('#ef6c00')
    expect(coverageHeatColor(50)).toBe('#f9a825')
    expect(coverageHeatColor(74.999)).toBe('#f9a825')
    expect(coverageHeatColor(75)).toBe('#9ccc65')
    expect(coverageHeatColor(99.999)).toBe('#9ccc65')
    expect(coverageHeatColor(100)).toBe('#2e7d32')
    expect(coverageHeatColor(250)).toBe('#2e7d32')
  })

  it('treats negative and non-finite values as the 0% band', () => {
    expect(coverageHeatColor(-5)).toBe('#c62828')
    expect(coverageHeatColor(Number.NaN)).toBe('#c62828')
  })
})
