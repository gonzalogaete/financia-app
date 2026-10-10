import { useState } from 'react'
import { MoneyInput } from '@/components/ui/MoneyInput'

export interface AllocationInputProps {
  /** Nombre del sobre, para la etiqueta accesible. */
  name: string
  allocated: number
  disabled?: boolean
  onCommit: (amount: number) => void
}

/**
 * Monto asignado a un sobre, editable en línea. Se guarda al salir del campo (o con Enter) y solo
 * si cambió; vacío equivale a 0. Mientras no se edita, muestra lo que diga la caché.
 */
export function AllocationInput({ name, allocated, disabled, onCommit }: AllocationInputProps) {
  const [draft, setDraft] = useState<number | null | undefined>(undefined)

  return (
    <MoneyInput
      aria-label={`Monto asignado a ${name}`}
      currency="CLP"
      allowNegative={false}
      placeholder="0"
      disabled={disabled}
      value={draft === undefined ? allocated : draft}
      onChange={setDraft}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      onBlur={() => {
        if (draft === undefined) return
        const amount = draft ?? 0
        setDraft(undefined)
        if (amount !== allocated) onCommit(amount)
      }}
      className="w-32 shrink-0 text-right font-bold"
    />
  )
}
