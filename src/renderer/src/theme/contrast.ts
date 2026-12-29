/**
 * Pure WCAG 2.x contrast helpers (no DOM, no MUI).
 * Supports #rgb, #rrggbb, rgb()/rgba(); semi-transparent foregrounds are
 * composited over their backdrop before measuring; semi-transparent
 * backgrounds are composited over white unless a backdrop is supplied.
 */

export interface ParsedColor {
  r: number
  g: number
  b: number
  a: number
}

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)))
}

export function parseColor(color: string): ParsedColor | null {
  const value = color.trim()
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value)
  if (hex !== null) {
    const raw = hex[1]
    const full =
      raw.length === 3
        ? raw
            .split('')
            .map((ch) => `${ch}${ch}`)
            .join('')
        : raw
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
      a: 1
    }
  }
  const fn = /^rgba?\(\s*([^)]+)\)$/i.exec(value)
  if (fn !== null) {
    const parts = fn[1].split(/[,\s/]+/).filter((part) => part.length > 0)
    if (parts.length !== 3 && parts.length !== 4) return null
    const channels = parts.slice(0, 3).map((part) => Number(part))
    const alpha = parts.length === 4 ? Number(parts[3]) : 1
    if (
      channels.some((channel) => !Number.isFinite(channel) || channel < 0 || channel > 255) ||
      !Number.isFinite(alpha) ||
      alpha < 0 ||
      alpha > 1
    ) {
      return null
    }
    return { r: channels[0], g: channels[1], b: channels[2], a: alpha }
  }
  return null
}

function toHex({ r, g, b }: ParsedColor): string {
  return `#${[r, g, b].map((channel) => clampByte(channel).toString(16).padStart(2, '0')).join('')}`
}

/** Alpha-composites `foreground` over an opaque `backdrop`, returning #rrggbb. */
export function compositeColor(foreground: string, backdrop: string): string {
  const fg = parseColor(foreground)
  const bg = parseColor(backdrop)
  if (fg === null) throw new RangeError(`contrast.invalidColor: ${foreground}`)
  if (bg === null) throw new RangeError(`contrast.invalidColor: ${backdrop}`)
  const a = fg.a
  return toHex({
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1
  })
}

function channelToLinear(channel: number): number {
  const s = channel / 255
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

/** WCAG relative luminance; translucent colors are composited over white. */
export function relativeLuminance(color: string): number {
  const resolved = parseColor(color)?.a === 1 ? color : compositeColor(color, '#ffffff')
  const parsed = parseColor(resolved)
  if (parsed === null) throw new RangeError(`contrast.invalidColor: ${color}`)
  return (
    0.2126 * channelToLinear(parsed.r) +
    0.7152 * channelToLinear(parsed.g) +
    0.0722 * channelToLinear(parsed.b)
  )
}

export function contrastRatio(foreground: string, background: string): number {
  const resolvedBackground =
    parseColor(background)?.a === 1 ? background : compositeColor(background, '#ffffff')
  const resolvedForeground =
    parseColor(foreground)?.a === 1 ? foreground : compositeColor(foreground, resolvedBackground)
  const l1 = relativeLuminance(resolvedForeground)
  const l2 = relativeLuminance(resolvedBackground)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

export interface ContrastThreshold {
  /** 4.5 for body text (default). */
  min?: number
}

export function meetsAA(ratio: number, threshold: ContrastThreshold = {}): boolean {
  const min = threshold.min ?? 4.5
  return ratio >= min
}
