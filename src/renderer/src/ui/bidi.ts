/**
 * Bidi isolation helpers.
 *
 * `<bdi>` / Unicode isolate controls keep numbers, URLs, coordinates, dates,
 * times, and Latin strings from reordering against surrounding Hebrew text.
 * Use the React components in `Bdi.tsx` for JSX children, and these string
 * helpers for attributes, SVG `<title>`/`<text>` content, and string props.
 */

const LRI = '\u2066'
const PDI = '\u2069'

export function isolateBidiText(value: string): string {
  if (value === '') return value
  return `${LRI}${value}${PDI}`
}

export function formatBidiTemplate(
  template: string,
  values: Record<string, string | number>
): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (whole, key: string) => {
    const value = values[key]
    return value === undefined ? whole : isolateBidiText(String(value))
  })
}
