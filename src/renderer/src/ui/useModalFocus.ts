import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

function focusableWithin(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => element.getAttribute('aria-hidden') !== 'true' && !element.hasAttribute('hidden')
  )
}

export interface ModalFocusOptions {
  onEscape?: () => void
}

/**
 * Traps Tab/Shift+Tab focus inside a custom modal, focuses the first focusable
 * element on open, handles Escape when requested, and restores focus to the
 * previously focused element on close. MUI Dialog handles this natively; this
 * hook covers the app's plain CSS modal-card dialogs.
 */
export function useModalFocus<T extends HTMLElement>(
  active = true,
  options: ModalFocusOptions = {}
): RefObject<T | null> {
  const containerRef = useRef<T | null>(null)
  const restoreRef = useRef<HTMLElement | null>(null)
  const onEscapeRef = useRef(options.onEscape)

  useEffect(() => {
    onEscapeRef.current = options.onEscape
  }, [options.onEscape])

  useEffect(() => {
    if (!active) return
    const container = containerRef.current
    if (container === null) return

    restoreRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    if (container.contains(document.activeElement)) {
      // An auto-focused field already owns focus; keep it.
    } else {
      const focusable = focusableWithin(container)
      if (focusable.length > 0) {
        focusable[0].focus()
      } else {
        container.focus()
      }
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        const escape = onEscapeRef.current
        if (escape !== undefined) {
          event.preventDefault()
          escape()
        }
        return
      }
      if (event.key !== 'Tab') return
      const focusables = focusableWithin(container)
      if (focusables.length === 0) {
        event.preventDefault()
        container.focus()
        return
      }
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const current = document.activeElement
      if (event.shiftKey) {
        if (current === first || !container.contains(current)) {
          event.preventDefault()
          last.focus()
        }
      } else if (current === last || !container.contains(current)) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true)
      const restore = restoreRef.current
      if (restore !== null && restore.isConnected) restore.focus()
      restoreRef.current = null
    }
  }, [active])

  return containerRef
}
