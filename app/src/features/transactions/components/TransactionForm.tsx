import { useId, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { useAccounts } from '@/features/accounts/api'
import { useBudget } from '@/features/budget/api'
import { errorMessage } from '@/lib/api-error'
import { currentMonth, todayCl } from '@/lib/month'
import {
  useCreateTransaction,
  useCreateTransfer,
  useDeleteTransaction,
  usePayees,
  useUpdateTransaction,
  type Transaction,
} from '../api'

export type FormKind = 'expense' | 'income' | 'transfer'

/** Valor de la opción "Sin cuenta" en los selectores (el bolsillo del espacio). */
const NONE = 'sin-cuenta'

export interface TransactionFormProps {
  spaceId: string
  /** Movimiento a editar (gasto o ingreso). Sin él, el formulario registra uno nuevo. */
  transaction?: Transaction
  /** Valores iniciales para uno nuevo (por ejemplo, el sueldo que llegó). */
  defaults?: {
    kind?: FormKind
    amount?: number
    payee?: string
    envelopeId?: string
    accountId?: string
  }
  onDone: () => void
  onCancel?: () => void
}

/**
 * Registro rápido: monto, sobre (en botones), cuenta y fecha. Un gasto puede quedar sin sobre y
 * clasificarse después. La fecha puede ser de meses anteriores, nunca futura.
 */
export function TransactionForm({
  spaceId,
  transaction,
  defaults,
  onDone,
  onCancel,
}: TransactionFormProps) {
  const accounts = useAccounts(spaceId)
  const budget = useBudget(spaceId, currentMonth())
  const payees = usePayees(spaceId)
  const create = useCreateTransaction(spaceId)
  const update = useUpdateTransaction(spaceId)
  const transfer = useCreateTransfer(spaceId)
  const remove = useDeleteTransaction(spaceId)
  const payeeListId = useId()

  const editing = Boolean(transaction)
  const [kind, setKind] = useState<FormKind>(
    transaction?.kind === 'income'
      ? 'income'
      : transaction
        ? 'expense'
        : (defaults?.kind ?? 'expense'),
  )
  const [amount, setAmount] = useState<number | null>(
    transaction ? Math.abs(transaction.amount) : (defaults?.amount ?? null),
  )
  const [envelopeId, setEnvelopeId] = useState<string | null>(
    transaction ? transaction.envelope_id : (defaults?.envelopeId ?? null),
  )
  const [accountId, setAccountId] = useState(transaction?.account_id ?? defaults?.accountId ?? '')
  const [toAccountId, setToAccountId] = useState('')
  const [date, setDate] = useState(transaction?.date ?? todayCl())
  const [payee, setPayee] = useState(transaction?.payee_name ?? defaults?.payee ?? '')
  const [notes, setNotes] = useState(transaction?.notes ?? '')
  const [problem, setProblem] = useState<string>()
  const [confirmDelete, setConfirmDelete] = useState(false)

  const all = accounts.data ?? []
  const open = all.filter((account) => !account.closed_at && !account.is_unassigned)
  const pocketId = all.find((account) => account.is_unassigned)?.id
  // El bolsillo del espacio se muestra como "Sin cuenta". Por defecto, la primera cuenta abierta
  // y, si no hay ninguna, sin cuenta.
  const asOption = (id: string) => (id && id === pocketId ? NONE : id)
  const fromAccount = asOption(accountId) || open[0]?.id || NONE
  const toAccountValue = (value: string) => (value === NONE ? null : value)
  const pending = create.isPending || update.isPending || transfer.isPending
  const error = create.error ?? update.error ?? transfer.error ?? remove.error

  const submit = () => {
    if (!amount || amount <= 0) return setProblem('Ingresa un monto mayor que cero')
    if (date > todayCl()) return setProblem('La fecha no puede ser futura')
    const options = { onSuccess: onDone }
    if (kind === 'transfer') {
      if (!toAccountId || toAccountId === fromAccount) {
        return setProblem('Elige la cuenta de destino')
      }
      transfer.mutate(
        {
          fromAccountId: toAccountValue(fromAccount),
          toAccountId: toAccountValue(toAccountId),
          amount,
          date,
          notes,
        },
        options,
      )
      return
    }
    const input = {
      kind,
      accountId: toAccountValue(fromAccount),
      amount,
      date,
      envelopeId: kind === 'expense' ? envelopeId : null,
      payee,
      notes,
    }
    if (transaction) update.mutate({ id: transaction.id, ...input }, options)
    else create.mutate(input, options)
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      {!editing && (
        <SegmentedControl
          label="Tipo de movimiento"
          options={[
            { value: 'expense', label: 'Gasto' },
            { value: 'income', label: 'Ingreso' },
            { value: 'transfer', label: 'Transferencia' },
          ]}
          value={kind}
          onChange={(next) => {
            setKind(next)
            setProblem(undefined)
          }}
        />
      )}

      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Monto
        <MoneyInput
          value={amount}
          onChange={(value) => {
            setAmount(value)
            setProblem(undefined)
          }}
          currency="CLP"
          allowNegative={false}
          placeholder="0"
          className="font-display text-2xl font-bold"
        />
      </label>

      {kind === 'expense' && (
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-2 p-0 text-sm font-bold">Sobre</legend>
          <div className="flex flex-wrap gap-2">
            {budget.data?.map((line) => (
              <Chip
                key={line.envelope_id}
                selected={envelopeId === line.envelope_id}
                onClick={() => setEnvelopeId(line.envelope_id)}
              >
                {line.name}
              </Chip>
            ))}
            <Chip selected={envelopeId === null} onClick={() => setEnvelopeId(null)}>
              Sin sobre
            </Chip>
          </div>
        </fieldset>
      )}

      <SelectField
        label={kind === 'transfer' ? 'Desde' : 'Cuenta'}
        value={fromAccount}
        onChange={(event) => setAccountId(event.target.value)}
      >
        {open.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name}
          </option>
        ))}
        <option value={NONE}>Sin cuenta</option>
      </SelectField>

      {kind === 'transfer' && (
        <SelectField
          label="Hacia"
          value={toAccountId}
          onChange={(event) => {
            setToAccountId(event.target.value)
            setProblem(undefined)
          }}
        >
          <option value="">Elige la cuenta</option>
          {open
            .filter((account) => account.id !== fromAccount)
            .map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          {fromAccount !== NONE && <option value={NONE}>Sin cuenta</option>}
        </SelectField>
      )}

      <TextField
        label="Fecha"
        type="date"
        value={date}
        max={todayCl()}
        onChange={(event) => {
          setDate(event.target.value)
          setProblem(undefined)
        }}
      />

      {kind !== 'transfer' && (
        <>
          <TextField
            label={kind === 'income' ? 'De dónde (opcional)' : 'Dónde (opcional)'}
            value={payee}
            maxLength={60}
            list={payeeListId}
            placeholder={kind === 'income' ? 'Empleador, cliente…' : 'Jumbo, Copec…'}
            onChange={(event) => setPayee(event.target.value)}
          />
          <datalist id={payeeListId}>
            {payees.data?.map((item) => (
              <option key={item.id} value={item.name} />
            ))}
          </datalist>
        </>
      )}

      <TextField
        label="Nota (opcional)"
        value={notes}
        maxLength={200}
        onChange={(event) => setNotes(event.target.value)}
      />

      {(problem ?? error) && (
        <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
          {problem ?? errorMessage(error)}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? 'Guardando…' : 'Guardar'}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        {transaction &&
          (confirmDelete ? (
            <Button
              variant="ghost"
              className="ml-auto text-over"
              disabled={remove.isPending}
              onClick={() => remove.mutate(transaction.id, { onSuccess: onDone })}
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
  )
}
