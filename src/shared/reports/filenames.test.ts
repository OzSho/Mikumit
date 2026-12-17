import { describe, expect, it } from 'vitest'
import {
  localDateStamp,
  reportFilenameBase,
  slugForFilename,
  withReportExtension
} from './filenames'

describe('slugForFilename', () => {
  it('preserves Hebrew letters', () => {
    expect(slugForFilename('מקלט רווח 1')).toBe('מקלט-רווח-1')
  })

  it('strips filesystem-hostile characters and collapses hyphens', () => {
    expect(slugForFilename('a/b\\c:d*e?f"g<h>i|j')).toBe('a-b-c-d-e-f-g-h-i-j')
    expect(slugForFilename('  a   b  ')).toBe('a-b')
  })

  it('falls back to report when empty or all-hostile', () => {
    expect(slugForFilename('')).toBe('report')
    expect(slugForFilename('   ')).toBe('report')
    expect(slugForFilename('///')).toBe('report')
  })

  it('caps length at 50 characters and trims a trailing hyphen', () => {
    const long = 'א'.repeat(60)
    const slug = slugForFilename(long)
    expect(Array.from(slug)).toHaveLength(50)

    const words = `${'a'.repeat(49)} b`
    expect(slugForFilename(words)).toBe('a'.repeat(49))
  })
})

describe('localDateStamp', () => {
  it('formats the local calendar date as YYYY-MM-DD', () => {
    expect(localDateStamp(new Date(2026, 0, 5, 12, 0, 0))).toBe('2026-01-05')
    expect(localDateStamp(new Date(2026, 11, 31, 23, 59, 0))).toBe('2026-12-31')
  })
})

describe('reportFilenameBase / withReportExtension', () => {
  it('builds kind-slug-date bases with the requested extension', () => {
    const date = new Date(2026, 5, 16, 10, 0, 0)
    expect(reportFilenameBase('shelter', 'מקלט רווח', date)).toBe(
      'shelter-מקלט-רווח-2026-06-16'
    )
    expect(reportFilenameBase('project', 'הפרויקט שלי', date)).toBe(
      'project-הפרויקט-שלי-2026-06-16'
    )
    expect(reportFilenameBase('situation', 'מפת שורש', date)).toBe(
      'situation-מפת-שורש-2026-06-16'
    )
    expect(withReportExtension('shelter-x-2026-06-16', 'pdf')).toBe(
      'shelter-x-2026-06-16.pdf'
    )
    expect(withReportExtension('project-x-2026-06-16', 'json')).toBe(
      'project-x-2026-06-16.json'
    )
  })
})
