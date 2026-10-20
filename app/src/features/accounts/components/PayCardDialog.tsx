import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Dialog } from '@/components/ui/Dialog'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { SelectField } from '@/components/ui/SelectField'
import { useCreateTransfer, useInstallments, useTransactions } from '@/features/transactions/api'
import { errorMessage } from '@/lib/api-error'
import { formatMoney } from '@/lib/money'
import { currentMonth, todayCl } from '@/lib/month'
import type { Account } from '../api'

/**
 * Pagar la tarjeta (Finan-042): una transferencia desde tu dinero. Sale de tu cuenta y baja la
 * deuda; no es un gasto nuevo, porque las compras y las cuotas ya contaron en el presupuesto.
 * Propone lo del mes (cuotas que se facturan y compras de una vez) o toda la deuda.
 */
export function PayCardDialog({
  spaceId,
  card,
  sources,
  onClose,
}: {
  spaceId: string
  card: Account
  /** Cuentas desde donde se paga: tu dinero (débito y dinero sin cuenta). */
  sources: Account[]
  onClose: () => void
}) {
  const month = currentMonth()
  const installments = useInstallments(spaceId, month)
  const movements = useTransactions(spaceId, { month, accountId: card.id })
  const transfer = useCreateTransfer(spaceId)
  const debt = Math.max(-card.balance, 0)

  const cuotas = (installments.data ?? [])
    .filter((item) => item.account_id === card.id)
    .reduce((total, item) => total + item.month_amount, 0)
  const purchases = (movements.data ?? [])
    .filter((t) => t.kind === 'expense' && !t.installments)
    .reduce((total, t) => total - t.amount, 0)
  const ofMonth = Math.min(cuotas + purchases, debt)

  const [amount, setAmount] = useState<number | null>(null)
  const [fromId, setFromId] = useState(sources.find((a) => !a.is_unassigned)?.id ?? '')
  const [problem, setProblem] = useState<string>()
  const value = amount ?? (ofMonth > 0 ? ofMonth : null)
  const from = sources.find((a) => a.id === fromId) ?? sources[0]

  const submit = () => {
    if (!value || value <= 0) return setProblem('Ingresa cuánto vas a pagar')
    if (!from) return setProblem('Elige desde qué cuenta pagas')
    transfer.mutate(
      {
        fromAccountId: from.is_unassigned ? null : from.id,
        toAccountId: card.id,
        amount: value,
        date: todayCl(),
        notes: `Pago ${card.name}`,
      },
      { onSuccess: onClose },
    )
  }

  return (
    <Dialog title={`Pagar ${card.name}`} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <p className="m-0 text-sm text-muted">
          Debes {formatMoney(debt, 'CLP')}. El pago sale de tu dinero y baja la deuda; no cuenta
          como gasto otra vez.
        </p>
        <div className="flex flex-wrap gap-2">
          {ofMonth > 0 && (
            <Chip selected={value === ofMonth} onClick={() => setAmount(ofMonth)}>
              Lo del mes {formatMoney(ofMonth, 'CLP')}
            </Chip>
          )}
          {debt > 0 && debt !== ofMonth && (
            <Chip selected={value === debt} onClick={() => setAmount(debt)}>
              Toda la deuda {formatMoney(debt, 'CLP')}
            </Chip>
          )}
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Monto
          <MoneyInput
            value={value}
            onChange={(next) => {
              setAmount(next)
              setProblem(undefined)
            }}
            currency="CLP"
            allowNegative={false}
            placeholder="0"
            className="font-display text-2xl font-bold"
          />
        </label>
        <SelectField
          label="Desde"
          value={from?.id ?? ''}
          onChange={(event) => setFromId(event.target.value)}
        >
          {sources.map((account) => (
            <option key={account.id} value={account.id}>
              {account.is_unassigned ? 'Sin cuenta' : account.name}
            </option>
          ))}
        </SelectField>
        {from && value ? (
          <p className="m-0 text-[13px] text-muted">
            {from.is_unassigned ? 'Tu dinero sin cuenta' : from.name} queda en{' '}
            <strong className="text-ink">{formatMoney(from.balance - value, 'CLP')}</strong> y la
            deuda baja a{' '}
            <strong className="text-ink">{formatMoney(Math.max(debt - value, 0), 'CLP')}</strong>.
          </p>
        ) : null}

        {(problem ?? transfer.error) && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            {problem ?? errorMessage(transfer.error)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={transfer.isPending}>
            {transfer.isPending ? 'Pagando…' : 'Pagar'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
