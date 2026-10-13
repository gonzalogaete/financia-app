import { useId, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  error?: string
}

/** Campo de texto con etiqueta y mensaje de error accesibles (estilo de la maqueta). */
export function TextField({ label, error, className, ...props }: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className={cn('flex flex-col gap-1.5 text-left', className)}>
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          'min-h-11 rounded-tile border bg-surface px-3 text-base text-ink',
          'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
          error ? 'border-over' : 'border-line',
        )}
        {...props}
      />
      {error && (
        <p id={errorId} className="m-0 text-sm font-semibold text-over">
          {error}
        </p>
      )}
    </div>
  )
}
