import { useEffect, useId, useRef, type RefObject } from 'react'

const focusableSelector = ['button:not([disabled])', 'input:not([disabled]):not([type="hidden"])', 'select:not([disabled])', 'textarea:not([disabled])', '[href]', '[tabindex]:not([tabindex="-1"])'].join(',')
let openModalCount = 0
let previousBodyOverflow = ''

export function useModalDialog<T extends HTMLElement = HTMLElement>(onClose: () => void, initialFocus?: RefObject<HTMLElement | null>) {
  const dialogRef = useRef<T>(null)
  const onCloseRef = useRef(onClose)
  const titleId = useId()
  onCloseRef.current = onClose
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (openModalCount === 0) { previousBodyOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden' }
    openModalCount += 1
    const dialog = dialogRef.current
    // Keep opening a dialog from activating a mobile keyboard or native date picker.
    ;(initialFocus?.current ?? dialog?.querySelector<HTMLElement>('[data-autofocus]') ?? dialog)?.focus({ preventScroll: true })
    const keydown = (event: KeyboardEvent) => {
      const current = dialogRef.current
      if (!current || [...document.querySelectorAll<HTMLElement>('[data-modal-dialog]')].at(-1) !== current) return
      if (event.key === 'Escape') { event.preventDefault(); onCloseRef.current(); return }
      if (event.key !== 'Tab') return
      const focusable = [...current.querySelectorAll<HTMLElement>(focusableSelector)].filter(element => !element.hidden && element.getClientRects().length > 0)
      if (!focusable.length) { event.preventDefault(); current.focus(); return }
      const first = focusable[0]; const last = focusable[focusable.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === current)) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', keydown)
    return () => { document.removeEventListener('keydown', keydown); openModalCount = Math.max(0, openModalCount - 1); if (openModalCount === 0) document.body.style.overflow = previousBodyOverflow; opener?.focus() }
  }, [initialFocus])
  return { dialogRef, titleId }
}
