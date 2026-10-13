import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { useAccounts } from '@/features/accounts/api'
import { useMe } from '@/features/household/api'
import { errorMessage } from '@/lib/api-error'
import { todayCl } from '@/lib/month'
import { useAddContribution, type Goal } from '../api'

/**
 * Apartar para una meta (el dinero sigue en tu cuenta, pero marcado) o usar lo apartado. La cuenta
 * es opcional y sirve para ver cuánto de su saldo es libre. En una meta del Hogar se aparta desde
 * tus cuentas personales.
 */
export function ContributionDialog({
  goal,
  spaceId,
  mode: initialMode,
  onClose,
}: {
  goal: Goal
  spaceId: string
  mode: 'add' | 'use'
  onClose: () => void
}) {
  const me = useMe()
  const personalId = me.data?.personal_space_id ?? spaceId
  const own = useAccounts(personalId)
  const space = useAccounts(spaceId)
  const add = useAddContribution()
  const [mode, setMode] = useState(initialMode)
  const [amount, setAmount] = useState<number | null>(null)
  const [accountId, setAccountId] = useState('')
  const [date, setDate] = useState(todayCl())
  const [notes, setNotes] = useState('')
  const [problem, setProblem] = useState<string>()

  // Mis cuentas personales y, si la meta es del Hogar, también las del Hogar.
  const accounts = [
    ...(own.data ?? []),
    ...(spaceId === personalId ? [] : (space.data ?? [])),
  ].filter((account) => !account.closed_at)

  return (
    <Dialog title={goal.name} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (!amount || amount <= 0) return setProblem('Ingresa un monto mayor que cero')
          add.mutate(
            {
              goalId: goal.id,
              amount: mode === 'add' ? amount : -amount,
              date,
              accountId: accountId || null,
              notes,
            },
            { onSuccess: onClose },
          )
        }}
      >
        <SegmentedControl
          label="Acción"
          options={[
            { value: 'add', label: 'Apartar' },
            { value: 'use', label: 'Usar' },
          ]}
          value={mode}
          onChange={setMode}
        />
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Monto en pesos
          <MoneyInput
            value={amount}
            onChange={(value) => {
              setAmount(value)
              setProblem(undefined)
            }}
            currency="CLP"
            allowNegative={false}
            placeholder="0"
          />
        </label>
        <SelectField
          label={
            mode === 'add' ? '¿En qué cuenta está ese dinero? (opcional)' : 'Sale de (opcional)'
          }
          value={accountId}
          onChange={(event) => setAccountId(event.target.value)}
        >
          <option value="">No indicar</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </SelectField>
        {mode === 'add' && (
          <p className="m-0 text-[13px] text-muted">
            El dinero no se mueve: queda marcado como apartado en esa cuenta. Para moverlo a una
            cuenta de ahorro, liga la meta a esa cuenta en "Editar meta".
          </p>
        )}
        <TextField
          label="Fecha"
          type="date"
          value={date}
          max={todayCl()}
          onChange={(event) => setDate(event.target.value)}
        />
        <TextField
          label="Nota (opcional)"
          value={notes}
          maxLength={200}
          onChange={(event) => setNotes(event.target.value)}
        />
        {(problem ?? add.error) && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            {problem ?? errorMessage(add.error)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={add.isPending}>
            {add.isPending ? 'Guardando…' : mode === 'add' ? 'Apartar' : 'Usar'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
