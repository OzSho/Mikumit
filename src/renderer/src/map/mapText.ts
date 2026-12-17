/** Global multiplier for SVG map labels/badges (M11 item 3). */
export const MAP_TEXT_SCALE = 1.5

export const MAP_FONT_PX = {
  zoneLabel: 12 * MAP_TEXT_SCALE,
  groupBadge: 11 * MAP_TEXT_SCALE,
  groupLabel: 12 * MAP_TEXT_SCALE,
  groupBadgeRadius: 10 * MAP_TEXT_SCALE,
  groupDotRadius: 4 * MAP_TEXT_SCALE,
  groupBadgeOffset: 14 * MAP_TEXT_SCALE,
  groupLabelOffset: 16 * MAP_TEXT_SCALE,
  stackBadge: 12 * MAP_TEXT_SCALE,
  stackBadgeRadius: 11 * MAP_TEXT_SCALE,
  childUncalibrated: 11 * MAP_TEXT_SCALE,
  shelterBadge: 10 * MAP_TEXT_SCALE,
  shelterBadgeRadius: 7 * MAP_TEXT_SCALE,
  measureLabel: 14 * MAP_TEXT_SCALE,
  placeholderLabel: 14 * MAP_TEXT_SCALE
} as const
