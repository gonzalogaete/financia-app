import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/cn'

export interface DialogProps {
  title: string
  onClose: () => void
  children: ReactNode
  className?: string
}

const FOCUSABLE =
  'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href]'

/**
 * Hoja (celular) o modal centrado (escritorio). Se monta abierto; para cerrarlo, el padre deja de
 * renderizarlo. Escape y el fondo cierran, el foco entra al primer campo, queda dentro de la hoja
 * con Tab y vuelve al elemento que la abrió.
 */
export function Dialog({ title, onClose, children, className }: DialogProps) {
  const titleId = useId()
  const panel = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)

  useEffect(() => {
    close.current = onClose
  }, [onClose])

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    panel.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        close.current()
        return
      }
      if (event.key !== 'Tab' || !panel.current) return
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      previous?.focus()
    }
  }, [])

  return createPortal(
    <div
      className="fixed inset-0 z-30 flex items-end justify-center bg-ink/40 lg:items-center lg:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close.current()
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'flex max-h-[92dvh] w-full flex-col gap-4 overflow-y-auto rounded-t-hero bg-surface p-5 pb-[max(env(safe-area-inset-bottom),20px)] lg:max-w-lg lg:rounded-hero lg:pb-5',
          className,
        )}
      >
        <h2
          id={titleId}
          className="m-0 min-w-0 font-display text-xl font-bold tracking-tight break-words"
        >
          {title}
        </h2>
        {children}
      </div>
    </div>,
    document.body,
  )
}
