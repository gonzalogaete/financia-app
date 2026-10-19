import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { useAccounts } from '@/features/accounts/api'
import { BalancePreview } from '@/features/accounts/components/BalancePreview'
import { errorMessage } from '@/lib/api-error'
import { todayCl } from '@/lib/month'
import { useGoalAllocations, useGoalTransfer, type Goal } from '../api'

const NONE = 'sin-cuenta'

/**
 * Meta ligada a una cuenta (por ejemplo Fintual): depositar o retirar es una transferencia real
 * entre esa cuenta y otra del espacio. Queda en Movimientos y la meta avanza con el saldo.
 */
export function DepositDialog({
  goal,
  spaceId,
  mode: initialMode,
  onClose,
}: {
  goal: Goal & { account_id: string }
  spaceId: string
  mode: 'in' | 'out'
  onClose: () => void
}) {
  const accounts = useAccounts(spaceId)
  const transfer = useGoalTransfer()
  const allocations = useGoalAllocations(spaceId)
  const [mode, setMode] = useState(initialMode)
  const [amount, setAmount] = useState<number | null>(null)
  const [otherId, setOtherId] = useState('')
  const [date, setDate] = useState(todayCl())
  const [problem, setProblem] = useState<string>()

  const all = accounts.data ?? []
  const linked = all.find((account) => account.id === goal.account_id)
  const others = all.filter(
    (account) => account.id !== goal.account_id && !account.closed_at && !account.is_unassigned,
  )
  const other = otherId || others[0]?.id || NONE
  const otherAccount = all.find((account) =>
    other === NONE ? account.is_unassigned : account.id === other,
  )
  const otherName = otherAccount && !otherAccount.is_unassigned ? otherAccount.name : 'Sin cuenta'
  const linkedName = goal.account_name ?? linked?.name ?? 'la cuenta de la meta'
  const deposit = mode === 'in'
  const siblings = allocations.data?.filter((x) => x.account_id === goal.account_id) ?? []
  const sharedAccount = siblings.length > 1
  const isRemainder = siblings.find((x) => x.goal_id === goal.id)?.takes_remainder ?? true

  return (
    <Dialog title={goal.name} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (!amount || amount <= 0) return setProblem('Ingresa un monto mayor que cero')
          transfer.mutate(
            {
              goalId: goal.id,
              amount,
              otherAccountId: other === NONE ? null : other,
              date,
              withdraw: !deposit,
            },
            { onSuccess: onClose },
          )
        }}
      >
        <SegmentedControl
          label="Acción"
          options={[
            { value: 'in', label: 'Depositar' },
            { value: 'out', label: 'Retirar' },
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
          label={deposit ? 'Sale de' : 'Llega a'}
          value={other}
          onChange={(event) => setOtherId(event.target.value)}
        >
          {others.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
          <option value={NONE}>Sin cuenta</option>
        </SelectField>
        <p className="m-0 text-sm">
          {deposit ? 'Llega a' : 'Sale de'} <strong>{linkedName}</strong>
        </p>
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
              account={otherAccount}
              name={otherName}
              delta={deposit ? -amount : amount}
            />
            <BalancePreview account={linked} name={linkedName} delta={deposit ? amount : -amount} />
          </div>
        ) : null}
        <p className="m-0 text-[13px] text-muted">
          Queda en Movimientos como transferencia.{' '}
          {sharedAccount && !isRemainder
            ? `${linkedName} financia varias metas: este ${deposit ? 'depósito' : 'retiro'} queda asignado a ${goal.name}.`
            : `La meta avanza con el saldo de ${linkedName}.`}
        </p>
        {(problem ?? transfer.error) && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            {problem ?? errorMessage(transfer.error)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={transfer.isPending}>
            {transfer.isPending ? 'Guardando…' : deposit ? 'Depositar' : 'Retirar'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
