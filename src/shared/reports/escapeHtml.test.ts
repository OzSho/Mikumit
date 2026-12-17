import { describe, expect, it } from 'vitest'
import { escapeHtml } from './escapeHtml'

describe('escapeHtml', () => {
  it('escapes a script tag', () => {
    expect(escapeHtml('<script>alert(1)</script>')).toBe(
      '&lt;script&gt;alert(1)&lt;/script&gt;'
    )
  })

  it('escapes ampersands', () => {
    expect(escapeHtml('a & b')).toBe('a &amp; b')
  })

  it('escapes double and single quotes', () => {
    expect(escapeHtml('quotes " and \' here')).toBe('quotes &quot; and &#39; here')
  })

  it('coerces non-strings to empty string', () => {
    expect(escapeHtml(null)).toBe('')
    expect(escapeHtml(undefined)).toBe('')
    expect(escapeHtml(42)).toBe('')
    expect(escapeHtml({})).toBe('')
  })

  it('preserves Hebrew text', () => {
    expect(escapeHtml('מקלט רווח')).toBe('מקלט רווח')
  })
})
