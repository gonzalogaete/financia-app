import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { TextField } from '@/components/ui/TextField'
import { errorMessage } from '@/lib/api-error'
import { useSetSalary, type Salary } from '../api'

/** Sueldo líquido y día de pago (privados). Se usa en el primer ingreso y en Ajustes. */
export function SalaryForm({
  initial,
  submitLabel,
  onSaved,
  children,
}: {
  initial: Salary | null
  submitLabel: string
  onSaved: () => void
  /** Botones extra junto a Guardar (por ejemplo "Ahora no"). */
  children?: ReactNode
}) {
  const save = useSetSalary()
  const [amount, setAmount] = useState<number | null>(initial?.amount ?? null)
  const [payDay, setPayDay] = useState(initial ? String(initial.pay_day) : '')
  const [error, setError] = useState<string>()

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        const day = Number(payDay)
        if (!amount || amount <= 0) return setError('Ingresa tu sueldo líquido')
        if (!Number.isInteger(day) || day < 1 || day > 31) {
          return setError('El día de pago va entre 1 y 31')
        }
        save.mutate({ amount, payDay: day }, { onSuccess: onSaved })
      }}
    >
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Sueldo líquido mensual
        <MoneyInput
          value={amount}
          onChange={(value) => {
            setAmount(value)
            setError(undefined)
          }}
          currency="CLP"
          allowNegative={false}
          placeholder="0"
        />
      </label>
      <TextField
        label="Día de pago"
        inputMode="numeric"
        value={payDay}
        placeholder="Ej: 25"
        onChange={(event) => {
          setPayDay(event.target.value.replace(/\D/g, '').slice(0, 2))
          setError(undefined)
        }}
      />
      {(error ?? save.error) && (
        <p role="alert" className="m-0 text-sm font-semibold text-over">
          {error ?? errorMessage(save.error)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Guardando…' : submitLabel}
        </Button>
        {children}
      </div>
    </form>
  )
}
