import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { useAccounts, type Account } from '@/features/accounts/api'
import { BalancePreview } from '@/features/accounts/components/BalancePreview'
import { errorMessage } from '@/lib/api-error'
import { todayCl } from '@/lib/month'
import { useRecordContribution } from '../api'

const NONE = 'sin-cuenta'

/**
 * Aportar al Hogar: sale de una cuenta personal y llega a una del Hogar (o a su dinero sin
 * cuenta). En tu presupuesto queda como gasto en "Aporte al hogar"; el Hogar ve cuánto aportaste,
 * no desde qué cuenta.
 */
export function ContributeDialog({
  householdId,
  personalId,
  suggested,
  onClose,
}: {
  householdId: string
  personalId: string
  /** Lo que falta por aportar este mes (se propone como monto). */
  suggested: number | null
  onClose: () => void
}) {
  const mine = useAccounts(personalId)
  const shared = useAccounts(householdId)
  const record = useRecordContribution(householdId)
  const [amount, setAmount] = useState<number | null>(suggested && suggested > 0 ? suggested : null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [date, setDate] = useState(todayCl())
  const [problem, setProblem] = useState<string>()

  const real = (list: typeof mine.data) =>
    (list ?? []).filter((account) => !account.closed_at && !account.is_unassigned)
  const fromValue = from || real(mine.data)[0]?.id || NONE
  const toValue = to || real(shared.data)[0]?.id || NONE
  // La cuenta elegida o, con "Sin cuenta", el bolsillo del espacio.
  const pick = (list: Account[] | undefined, value: string) =>
    (list ?? []).find((account) => (value === NONE ? account.is_unassigned : account.id === value))
  const fromAccount = pick(mine.data, fromValue)
  const toAccount = pick(shared.data, toValue)

  return (
    <Dialog title="Aportar al hogar" onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (!amount || amount <= 0) return setProblem('Ingresa un monto mayor que cero')
          record.mutate(
            {
              amount,
              fromAccountId: fromValue === NONE ? null : fromValue,
              toAccountId: toValue === NONE ? null : toValue,
              date,
            },
            { onSuccess: onClose },
          )
        }}
      >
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
            placeholder="$0"
          />
        </label>
        <SelectField
          label="Sale de (tu cuenta)"
          value={fromValue}
          onChange={(e) => setFrom(e.target.value)}
        >
          {real(mine.data).map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
          <option value={NONE}>Sin cuenta</option>
        </SelectField>
        <SelectField
          label="Llega a (cuenta del hogar)"
          value={toValue}
          onChange={(e) => setTo(e.target.value)}
        >
          {real(shared.data).map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
          <option value={NONE}>Sin cuenta (fondo común)</option>
        </SelectField>
        <TextField
          label="Fecha"
          type="date"
          value={date}
          max={todayCl()}
          onChange={(event) => setDate(event.target.value)}
        />
        {amount ? (
          <div className="flex flex-col gap-1.5 rounded-tile border border-line p-3">
            <span className="text-sm font-bold">Al confirmar, así quedan</span>
            <BalancePreview
              account={fromAccount}
              name={
                fromAccount && !fromAccount.is_unassigned
                  ? fromAccount.name
                  : 'Tu dinero sin cuenta'
              }
              delta={-amount}
            />
            <BalancePreview
              account={toAccount}
              name={
                toAccount && !toAccount.is_unassigned ? toAccount.name : 'Fondo común del hogar'
              }
              delta={amount}
            />
          </div>
        ) : null}
        <p className="m-0 text-[13px] text-muted">
          En tu presupuesto queda como gasto en "Aporte al hogar". En el Hogar se ve cuánto
          aportaste, no desde qué cuenta.
        </p>
        {(problem ?? record.error) && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            {problem ?? errorMessage(record.error)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={record.isPending}>
            {record.isPending ? 'Guardando…' : 'Aportar'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
