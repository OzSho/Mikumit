import type { Theme } from '@mui/material/styles'
import { SHADOW_TOKEN_INDEX, SPACING_STEPS, TYPOGRAPHY_SCALE, type ShadowTokenName } from './tokens'

function toKebab(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

function flattenColorTokens(prefix: string, value: unknown, out: Record<string, string>): void {
  if (typeof value === 'string') {
    if (prefix !== '') out[prefix] = value
    return
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      const nextPrefix = prefix === '' ? toKebab(key) : `${prefix}-${toKebab(key)}`
      flattenColorTokens(nextPrefix, nested, out)
    }
  }
}

export function buildThemeCssVars(theme: Theme): Record<string, string> {
  const palette = theme.palette
  const colors: Record<string, string> = {}
  const add = (name: string, value: string): void => {
    colors[name] = value
  }

  add('bg-default', palette.background.default)
  add('bg-paper', palette.background.paper)
  add('text-primary', palette.text.primary)
  add('text-secondary', palette.text.secondary)
  add('text-disabled', palette.text.disabled)
  add('divider', palette.divider)
  add('action-hover', palette.action.hover)
  add('action-selected', palette.action.selected)
  for (const key of ['primary', 'secondary', 'error', 'warning', 'success', 'info'] as const) {
    add(`${key}-main`, palette[key].main)
    add(`${key}-dark`, palette[key].dark)
    add(`${key}-light`, palette[key].light)
    add(`${key}-contrast`, palette[key].contrastText)
  }
  flattenColorTokens('', palette.custom, colors)

  const vars: Record<string, string> = {}
  for (const [name, value] of Object.entries(colors)) {
    vars[`--mk-color-${name}`] = value
  }
  for (const step of SPACING_STEPS) {
    vars[`--mk-space-${String(step).replace('.', '-')}`] = theme.spacing(step)
  }
  const baseRadius = Number(theme.shape.borderRadius)
  vars['--mk-radius-sm'] = `${baseRadius}px`
  vars['--mk-radius-md'] = `${baseRadius * 2}px`
  vars['--mk-radius-pill'] = '999px'
  vars['--mk-radius-circle'] = '50%'
  for (const [name, size] of Object.entries(TYPOGRAPHY_SCALE)) {
    vars[`--mk-font-${name}`] = size
  }
  for (const [name, index] of Object.entries(SHADOW_TOKEN_INDEX)) {
    vars[`--mk-shadow-${name}`] = theme.shadows[index]
  }
  return vars
}

export function applyThemeCssVars(
  theme: Theme,
  root: HTMLElement = document.documentElement
): void {
  const vars = buildThemeCssVars(theme)
  for (const [name, value] of Object.entries(vars)) {
    root.style.setProperty(name, value)
  }
}

export type { ShadowTokenName }
