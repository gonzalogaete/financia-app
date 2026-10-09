import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'> {
  selected?: boolean
  /** Color del punto (token CSS), por ejemplo `var(--color-env-orange-ink)`. */
  dotColor?: string
}

export function Chip({ selected = false, dotColor, className, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border-2 px-3 text-[13px] font-bold',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        selected ? 'border-accent bg-accent-soft' : 'border-line bg-surface',
        className,
      )}
      {...props}
    >
      {dotColor && (
        <span aria-hidden="true" className="size-3 rounded-full" style={{ background: dotColor }} />
      )}
      {children}
    </button>
  )
}
