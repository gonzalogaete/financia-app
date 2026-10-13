import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { SelectField } from '@/components/ui/SelectField'
import { useAccounts } from '@/features/accounts/api'
import { BalancePreview } from '@/features/accounts/components/BalancePreview'
import { useCreateTransaction } from '@/features/transactions/api'
import { errorMessage } from '@/lib/api-error'
import { todayCl } from '@/lib/month'
import type { BudgetLine } from '../api'

/** Valor de la opción "Sin cuenta" (el bolsillo del espacio). */
const NONE = 'sin-cuenta'

/**
 * "Pagar" un sobre de pago único: registra hoy el gasto por lo que falta, en la cuenta con que se
 * pagó la última vez. El monto y la cuenta se pueden cambiar antes de confirmar.
 */
export function PayDialog({
  spaceId,
  line,
  onClose,
}: {
  spaceId: string
  line: BudgetLine
  onClose: () => void
}) {
  const accounts = useAccounts(spaceId)
  const create = useCreateTransaction(spaceId)
  const [amount, setAmount] = useState<number | null>(Math.max(line.available, 0) || null)
  const [accountId, setAccountId] = useState('')
  const [problem, setProblem] = useState<string>()

  const open = (accounts.data ?? []).filter(
    (account) => !account.closed_at && !account.is_unassigned,
  )
  const fallback = open.some((account) => account.id === line.last_account_id)
    ? line.last_account_id
    : open[0]?.id
  const account = accountId || fallback || NONE

  return (
    <Dialog title={`Pagar ${line.name}`} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (!amount || amount <= 0) return setProblem('Ingresa un monto mayor que cero')
          create.mutate(
            {
              kind: 'expense',
              accountId: account === NONE ? null : account,
              amount,
              date: todayCl(),
              envelopeId: line.envelope_id,
              payee: line.name,
              notes: '',
            },
            { onSuccess: onClose },
          )
        }}
      >
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">Monto</span>
          <MoneyInput
            aria-label="Monto"
            currency="CLP"
            value={amount}
            onChange={(next) => {
              setAmount(next)
              setProblem(undefined)
            }}
            allowNegative={false}
            placeholder="0"
          />
        </div>
        <SelectField
          label="Cuenta"
          value={account}
          onChange={(event) => setAccountId(event.target.value)}
        >
          {open.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
          <option value={NONE}>Sin cuenta</option>
        </SelectField>
        {amount ? (
          <BalancePreview
            account={(accounts.data ?? []).find((item) =>
              account === NONE ? item.is_unassigned : item.id === account,
            )}
            name={open.find((item) => item.id === account)?.name ?? 'Tu dinero sin cuenta'}
            delta={-amount}
          />
        ) : null}
        <p className="m-0 text-[13px] text-muted">Se registra hoy como gasto en {line.name}.</p>
        {(problem ?? create.error) && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            {problem ?? errorMessage(create.error)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? 'Pagando…' : 'Pagar'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
