import { describe, expect, it } from 'vitest'
import { REPORT_CSS } from './styles'

describe('REPORT_CSS', () => {
  it('contains the embedded Heebo font face and body family', () => {
    expect(REPORT_CSS).toContain("font-family:'Heebo'")
    expect(REPORT_CSS).toContain('data:font/woff2;base64,')
    expect(REPORT_CSS).toContain("font-family: 'Heebo', sans-serif")
  })

  it('contains A4 print page setup and print rules', () => {
    expect(REPORT_CSS).toContain('@page { size: A4; margin: 15mm; }')
    expect(REPORT_CSS).toContain('page-break-inside: avoid')
    expect(REPORT_CSS).toContain('break-inside: avoid')
    expect(REPORT_CSS).toContain('print-color-adjust: exact')
  })
})
