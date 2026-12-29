import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { formatBidiTemplate, isolateBidiText } from './bidi'
import { Bdi, BidiTemplate } from './Bdi'

describe('bidi isolation helpers', () => {
  it('wraps non-empty text in Unicode LTR isolates and leaves empty text alone', () => {
    expect(isolateBidiText('08:00–14:00')).toBe('\u206608:00–14:00\u2069')
    expect(isolateBidiText('')).toBe('')
  })

  it('formats a template with isolated placeholder values and keeps literal text', () => {
    const result = formatBidiTemplate('גרסה {version}', { version: '1.2.0' })
    expect(result).toBe('גרסה \u20661.2.0\u2069')
  })

  it('leaves unknown placeholders untouched in string templates', () => {
    expect(formatBidiTemplate('{missing}', {})).toBe('{missing}')
  })
})

describe('Bdi and BidiTemplate components', () => {
  it('renders <bdi> children', () => {
    expect(renderToStaticMarkup(<Bdi>{'32.0853, 34.7818'}</Bdi>)).toBe(
      '<bdi>32.0853, 34.7818</bdi>'
    )
  })

  it('wraps each template value in its own <bdi>', () => {
    const html = renderToStaticMarkup(
      <BidiTemplate
        template="מקלטים: {shelters}, קבוצות: {groups}"
        values={{ shelters: 4, groups: 2 }}
      />
    )
    expect(html).toContain('<bdi>4</bdi>')
    expect(html).toContain('<bdi>2</bdi>')
    expect(html).toContain('מקלטים: ')
    expect(html).toContain(', קבוצות: ')
  })
})
