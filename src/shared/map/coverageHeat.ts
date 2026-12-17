export function coverageHeatColor(coveragePercent: number): string {
  const percent = Number.isFinite(coveragePercent) ? coveragePercent : 0
  if (percent < 25) return '#c62828'
  if (percent < 50) return '#ef6c00'
  if (percent < 75) return '#f9a825'
  if (percent < 100) return '#9ccc65'
  return '#2e7d32'
}
