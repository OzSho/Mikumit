import { describe, expect, it } from 'vitest'
import { isWebgl2Available } from './webglSupport'

describe('isWebgl2Available', () => {
  it('returns true when the probe returns a WebGL2 context', () => {
    expect(isWebgl2Available(() => ({ getParameter: () => 'renderer' }))).toBe(true)
  })

  it('returns false for null/undefined probes and thrown errors', () => {
    expect(isWebgl2Available(() => null)).toBe(false)
    expect(isWebgl2Available(() => undefined)).toBe(false)
    expect(
      isWebgl2Available(() => {
        throw new Error('WebGL blocked')
      })
    ).toBe(false)
  })

  it('returns false when document is unavailable', () => {
    expect(isWebgl2Available()).toBe(false)
  })
})
