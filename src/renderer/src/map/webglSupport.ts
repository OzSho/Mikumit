export type Webgl2Probe = () => unknown

export function isWebgl2Available(probe?: Webgl2Probe): boolean {
  try {
    if (probe !== undefined) return Boolean(probe())
    if (typeof document === 'undefined') return false
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2'))
  } catch {
    return false
  }
}
