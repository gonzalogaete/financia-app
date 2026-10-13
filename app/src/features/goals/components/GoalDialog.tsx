import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { useAccounts } from '@/features/accounts/api'
import { errorMessage } from '@/lib/api-error'
import { todayCl } from '@/lib/month'
import { useCreateGoal, useDeleteGoal, useUpdateGoal, type Goal, type GoalCurrency } from '../api'

/** Montos en UF: la API usa número con decimales; el campo, unidad mínima (4 decimales). */
const UF_SCALE = 10_000

/**
 * Crear o editar una meta. Todo es opcional salvo el nombre: sin objetivo se ahorra "lo más que se
 * pueda"; con cuenta ligada (Fintual, cuenta de ahorro), su saldo cuenta como ahorrado.
 */
export function GoalDialog({
  spaceId,
  goal,
  onClose,
}: {
  spaceId: string
  goal?: Goal
  onClose: () => void
}) {
  const navigate = useNavigate()
  const accounts = useAccounts(spaceId)
  const create = useCreateGoal(spaceId)
  const update = useUpdateGoal()
  const remove = useDeleteGoal()

  const [name, setName] = useState(goal?.name ?? '')
  const [currency, setCurrency] = useState<GoalCurrency>(goal?.currency ?? 'CLP')
  const [target, setTarget] = useState<number | null>(
    goal?.target_amount == null
      ? null
      : goal.currency === 'UF'
        ? Math.round(goal.target_amount * UF_SCALE)
        : goal.target_amount,
  )
  const [targetDate, setTargetDate] = useState(goal?.target_date ?? '')
  const [monthly, setMonthly] = useState<number | null>(goal?.monthly_amount ?? null)
  const [accountId, setAccountId] = useState(goal?.account_id ?? '')
  const [nameError, setNameError] = useState<string>()
  const [confirmDelete, setConfirmDelete] = useState(false)

  const pending = create.isPending || update.isPending
  const error = create.error ?? update.error ?? remove.error
  const linkable = (accounts.data ?? []).filter((a) => !a.is_unassigned && !a.closed_at)

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) return setNameError('Ponle un nombre a la meta')
    const input = {
      name: trimmed,
      currency,
      targetAmount:
        target === null || target === 0 ? null : currency === 'UF' ? target / UF_SCALE : target,
      targetDate: targetDate || null,
      monthlyAmount: monthly || null,
      accountId: accountId || null,
    }
    if (goal) update.mutate({ id: goal.id, ...input }, { onSuccess: onClose })
    else
      create.mutate(input, {
        onSuccess: (id) => {
          onClose()
          void navigate({ to: '/ahorros/$goalId', params: { goalId: id } })
        },
      })
  }

  return (
    <Dialog title={goal ? 'Editar meta' : 'Nueva meta'} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <TextField
          label="Nombre"
          value={name}
          maxLength={60}
          placeholder="Pie del depto, Viaje a…"
          error={nameError}
          onChange={(event) => {
            setName(event.target.value)
            setNameError(undefined)
          }}
        />

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">Objetivo (opcional)</span>
          <SegmentedControl
            label="Moneda del objetivo"
            options={[
              { value: 'CLP', label: 'Pesos' },
              { value: 'UF', label: 'UF' },
            ]}
            value={currency}
            onChange={(next) => {
              setCurrency(next)
              setTarget(null)
            }}
          />
          <MoneyInput
            aria-label="Objetivo"
            value={target}
            onChange={setTarget}
            currency={currency === 'UF' ? 'CLF' : 'CLP'}
            allowNegative={false}
            placeholder="Sin objetivo: ahorrar lo más posible"
          />
        </div>

        <TextField
          label="Para cuándo (opcional)"
          type="date"
          value={targetDate}
          min={todayCl()}
          onChange={(event) => setTargetDate(event.target.value)}
        />

        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Cuánto destinas al mes (opcional)
          <MoneyInput
            value={monthly}
            onChange={setMonthly}
            currency="CLP"
            allowNegative={false}
            placeholder="0"
          />
        </label>

        <SelectField
          label="Cuenta donde está el ahorro (opcional)"
          value={accountId}
          onChange={(event) => setAccountId(event.target.value)}
        >
          <option value="">Ninguna: lo voy apartando</option>
          {linkable.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </SelectField>
        <p className="-mt-2 m-0 text-[13px] text-muted">
          Con una cuenta (por ejemplo Fintual), su saldo cuenta como ahorrado. Sin cuenta, apartas
          montos que siguen en tus cuentas.
        </p>

        {error && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            {errorMessage(error)}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          {goal &&
            (confirmDelete ? (
              <Button
                variant="ghost"
                className="ml-auto text-over"
                disabled={remove.isPending}
                onClick={() =>
                  remove.mutate(goal.id, {
                    onSuccess: () => {
                      onClose()
                      void navigate({ to: '/ahorros' })
                    },
                  })
                }
              >
                {remove.isPending ? 'Eliminando…' : 'Sí, eliminar'}
              </Button>
            ) : (
              <Button
                variant="ghost"
                className="ml-auto text-over"
                onClick={() => setConfirmDelete(true)}
              >
                Eliminar
              </Button>
            ))}
        </div>
      </form>
    </Dialog>
  )
}
