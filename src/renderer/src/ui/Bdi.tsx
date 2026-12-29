import { Fragment, type ReactNode } from 'react'

export function Bdi({ children }: { children: ReactNode }): React.JSX.Element {
  return <bdi>{children}</bdi>
}

export interface BidiTemplateProps {
  template: string
  values: Record<string, string | number>
}

/**
 * Renders a `{placeholder}` template with every substituted value wrapped in
 * `<bdi>` so numbers, times, and Latin text stay isolated inside Hebrew text.
 */
export function BidiTemplate({ template, values }: BidiTemplateProps): React.JSX.Element {
  const parts: ReactNode[] = []
  const pattern = /\{([a-zA-Z0-9_]+)\}/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let index = 0
  while ((match = pattern.exec(template)) !== null) {
    if (match.index > lastIndex) parts.push(template.slice(lastIndex, match.index))
    const key = match[1]
    const value = values[key]
    parts.push(<bdi key={`${key}:${index}`}>{value === undefined ? match[0] : String(value)}</bdi>)
    lastIndex = match.index + match[0].length
    index += 1
  }
  if (lastIndex < template.length) parts.push(template.slice(lastIndex))
  return <Fragment>{parts}</Fragment>
}
