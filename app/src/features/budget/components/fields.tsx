import type { ReactNode } from 'react'
import { errorMessage } from '@/lib/api-error'

/** Etiqueta + control + error de validación, para los formularios del presupuesto. */
export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      {children}
      {error && <p className="m-0 text-sm font-semibold text-over">{error}</p>}
    </div>
  )
}

/** Error de la API, en español y sin texto técnico. */
export function ApiAlert({ error }: { error: unknown }) {
  return (
    <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
      {errorMessage(error, 'No pudimos guardar los cambios. Inténtalo de nuevo.')}
    </p>
  )
}
