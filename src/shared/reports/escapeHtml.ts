const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}

/**
 * Escapes a value for safe interpolation into report HTML.
 * Non-strings are coerced to an empty string.
 */
export function escapeHtml(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char])
}
