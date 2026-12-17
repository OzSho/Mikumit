import { useEffect } from 'react'
import { useProjectStore } from '../stores/projectStore'

function isEditableTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null
  if (element === null) return false
  const tag = element.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    element.isContentEditable === true
  )
}

export function useUndoRedoShortcuts(enabled = true): void {
  useEffect(() => {
    if (!enabled) return

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (!event.ctrlKey && !event.metaKey) return
      if (event.altKey) return
      if (isEditableTarget(event.target)) return
      if (document.querySelector('[role="dialog"]') !== null) return

      const key = event.key.toLowerCase()
      const isUndo = key === 'z' && !event.shiftKey
      const isRedo = (key === 'z' && event.shiftKey) || key === 'y'
      if (!isUndo && !isRedo) return

      event.preventDefault()
      const store = useProjectStore.getState()
      if (isUndo) store.undo()
      else store.redo()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled])
}
