// @vitest-environment jsdom
import { useState } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useModalFocus } from './useModalFocus'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function ModalHarness({
  onEscape,
  onClose
}: {
  onEscape?: () => void
  onClose: () => void
}): React.JSX.Element {
  const ref = useModalFocus<HTMLDivElement>(true, { onEscape })
  return (
    <div ref={ref} role="dialog" aria-modal="true" tabIndex={-1} aria-label="בדיקה">
      <button type="button" onClick={onClose}>
        ראשון
      </button>
      <button type="button">שני</button>
    </div>
  )
}

function App(): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const escapeHandler = vi.fn(() => setOpen(false))
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        פתח
      </button>
      {open ? <ModalHarness onEscape={escapeHandler} onClose={() => setOpen(false)} /> : null}
    </div>
  )
}

describe('useModalFocus', () => {
  let container: HTMLElement | null = null
  let root: Root | null = null

  afterEach(() => {
    if (root !== null) {
      act(() => root?.unmount())
    }
    container?.remove()
    container = null
    root = null
    document.body.innerHTML = ''
  })

  it('moves focus into the modal, traps Tab cycles, and restores focus to the trigger', async () => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root?.render(<App />)
    })

    const trigger = container.querySelector('button')
    expect(trigger).not.toBeNull()
    trigger?.focus()
    await act(async () => {
      trigger?.click()
    })

    const dialog = document.querySelector('[role="dialog"]') as HTMLElement | null
    expect(dialog).not.toBeNull()
    const buttons = dialog?.querySelectorAll('button') ?? []
    expect(document.activeElement).toBe(buttons[0])

    await act(async () => {
      buttons[1].focus()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    })
    expect(document.activeElement).toBe(buttons[0])

    await act(async () => {
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true })
      )
    })
    expect(document.activeElement).toBe(buttons[1])

    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })
})
