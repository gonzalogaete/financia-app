import { useId, type ReactNode, type SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string
  children: ReactNode
}

/** Lista desplegable nativa con etiqueta (en el iPhone abre el selector del sistema). */
export function SelectField({ label, className, children, ...props }: SelectFieldProps) {
  const id = useId()
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5 text-left', className)}>
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <select
        id={id}
        className={cn(
          // w-full + min-w-0: una opción larga no ensancha el campo más allá de la pantalla.
          'min-h-11 w-full min-w-0 rounded-tile border border-line bg-surface px-3 text-base text-ink',
          'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
        )}
        {...props}
      >
        {children}
      </select>
    </div>
  )
}
