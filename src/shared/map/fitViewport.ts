import { pxToMeters } from '../domain/geometry'
import type { Point2D } from '../domain/types'

export interface Viewport {
  tx: number
  ty: number
  scale: number
}

export interface PaneSize {
  width: number
  height: number
}

export const MIN_VIEWPORT_SCALE = 1e-6
export const MAX_VIEWPORT_SCALE = 1e6

const ERROR_INVALID_INPUT = 'viewport.invalidInput'

export function fitViewport(
  imageWpx: number,
  imageHpx: number,
  imagePxPerMeter: number,
  paneWpx: number,
  paneHpx: number,
  paddingPx: number
): Viewport {
  if (
    !isPositiveFinite(imageWpx) ||
    !isPositiveFinite(imageHpx) ||
    !isPositiveFinite(imagePxPerMeter) ||
    !isPositiveFinite(paneWpx) ||
    !isPositiveFinite(paneHpx) ||
    !Number.isFinite(paddingPx) ||
    paddingPx < 0
  ) {
    throw new RangeError(ERROR_INVALID_INPUT)
  }

  const availableW = paneWpx - 2 * paddingPx
  const availableH = paneHpx - 2 * paddingPx
  if (!isPositiveFinite(availableW) || !isPositiveFinite(availableH)) {
    throw new RangeError(ERROR_INVALID_INPUT)
  }

  const imageMeters = pxToMeters({ x: imageWpx, y: imageHpx }, imagePxPerMeter)
  const rawScale = Math.min(availableW / imageMeters.x, availableH / imageMeters.y)
  if (Number.isNaN(rawScale)) {
    throw new RangeError(ERROR_INVALID_INPUT)
  }

  const scale = Math.min(MAX_VIEWPORT_SCALE, Math.max(MIN_VIEWPORT_SCALE, rawScale))
  const scaledW = imageMeters.x * scale
  const scaledH = imageMeters.y * scale
  if (!Number.isFinite(scaledW) || !Number.isFinite(scaledH)) {
    throw new RangeError(ERROR_INVALID_INPUT)
  }

  const tx = (paneWpx - scaledW) / 2
  const ty = (paneHpx - scaledH) / 2
  if (!Number.isFinite(tx) || !Number.isFinite(ty)) {
    throw new RangeError(ERROR_INVALID_INPUT)
  }

  return { tx, ty, scale }
}

export function localToScreen(point: Point2D, viewport: Viewport, pane: PaneSize): Point2D {
  assertValidPoint(point)
  assertValidViewport(viewport)
  assertValidPane(pane)
  return {
    x: point.x * viewport.scale + viewport.tx,
    y: point.y * viewport.scale + viewport.ty
  }
}

export function screenToLocal(point: Point2D, viewport: Viewport, pane: PaneSize): Point2D {
  assertValidPoint(point)
  assertValidViewport(viewport)
  assertValidPane(pane)
  return {
    x: (point.x - viewport.tx) / viewport.scale,
    y: (point.y - viewport.ty) / viewport.scale
  }
}

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0
}

function assertValidPoint(point: Point2D): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError(ERROR_INVALID_INPUT)
  }
}

function assertValidPane(pane: PaneSize): void {
  if (!isPositiveFinite(pane.width) || !isPositiveFinite(pane.height)) {
    throw new RangeError(ERROR_INVALID_INPUT)
  }
}

function assertValidViewport(viewport: Viewport): void {
  if (
    !Number.isFinite(viewport.tx) ||
    !Number.isFinite(viewport.ty) ||
    !isPositiveFinite(viewport.scale)
  ) {
    throw new RangeError(ERROR_INVALID_INPUT)
  }
}
