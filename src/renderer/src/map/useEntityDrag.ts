import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { ID, Point2D } from '../../../shared/domain/types'

export interface EntityDragOptions {
  entityId: ID
  position: Point2D
  enabled: boolean
  scale: number
  onCommit: (position: Point2D) => void
}

export interface EntityDragState {
  dragging: boolean
  dragPosition: Point2D | null
  handlePointerDown: (event: ReactPointerEvent<Element>) => void
}

interface DragSession {
  startX: number
  startY: number
  origin: Point2D
  current: Point2D
  moved: boolean
}

interface DragState {
  entityId: ID
  dragging: boolean
  dragPosition: Point2D | null
}

export function useEntityDrag({
  entityId,
  position,
  enabled,
  scale,
  onCommit
}: EntityDragOptions): EntityDragState {
  const [dragState, setDragState] = useState<DragState>({
    entityId,
    dragging: false,
    dragPosition: null
  })
  const dragging = dragState.entityId === entityId && dragState.dragging
  const dragPosition = dragState.entityId === entityId ? dragState.dragPosition : null
  const sessionRef = useRef<DragSession | null>(null)
  const onCommitRef = useRef(onCommit)

  useEffect(() => {
    onCommitRef.current = onCommit
  }, [onCommit])

  useEffect(() => {
    sessionRef.current = null
  }, [entityId])

  useEffect(() => {
    if (!dragging) return

    const handleMove = (event: PointerEvent): void => {
      const session = sessionRef.current
      if (session === null || scale <= 0) return
      const dx = (event.clientX - session.startX) / scale
      const dy = (event.clientY - session.startY) / scale
      if (dx === 0 && dy === 0) return
      const next = { x: session.origin.x + dx, y: session.origin.y + dy }
      session.current = next
      session.moved = true
      setDragState({ entityId, dragging: true, dragPosition: next })
    }

    const cancel = (): void => {
      sessionRef.current = null
      setDragState({ entityId, dragging: false, dragPosition: null })
    }

    const handleUp = (): void => {
      const session = sessionRef.current
      sessionRef.current = null
      setDragState({ entityId, dragging: false, dragPosition: null })
      if (session !== null && session.moved) {
        onCommitRef.current(session.current)
      }
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      cancel()
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [dragging, scale, entityId])

  const handlePointerDown = (event: ReactPointerEvent<Element>): void => {
    if (!enabled || event.button !== 0 || !Number.isFinite(scale) || scale <= 0) return
    event.stopPropagation()
    event.preventDefault()
    const origin = { x: position.x, y: position.y }
    sessionRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      origin,
      current: origin,
      moved: false
    }
    setDragState({ entityId, dragging: true, dragPosition: origin })
  }

  return { dragging, dragPosition, handlePointerDown }
}
