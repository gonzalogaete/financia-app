import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { errorMessage } from '@/lib/api-error'
import {
  useCloseAccount,
  useCreateAccount,
  useDeleteAccount,
  useInstitutions,
  useUpdateAccount,
  type Account,
  type AccountType,
} from '../api'
import { ACCOUNT_TYPE_OPTIONS, INSTITUTION_KIND_LABEL } from '../labels'

export interface AccountDialogProps {
  spaceId: string
  /** Sin cuenta, el diálogo crea una nueva. */
  account?: Account
  onClose: () => void
}

/**
 * Crear o editar una cuenta: nombre, tipo, banco (opcional, lista de la CMF) y saldo de hoy.
 * En crédito se pide la deuda en positivo y se guarda en negativo.
 */
export function AccountDialog({ spaceId, account, onClose }: AccountDialogProps) {
  const institutions = useInstitutions()
  const create = useCreateAccount(spaceId)
  const update = useUpdateAccount(spaceId)
  const close = useCloseAccount(spaceId)
  const remove = useDeleteAccount(spaceId)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const [name, setName] = useState(account?.name ?? '')
  const [type, setType] = useState<AccountType>(account?.type ?? 'debit')
  const [institutionId, setInstitutionId] = useState(account?.institution_id ?? '')
  const opening = account?.opening_balance ?? 0
  const [amount, setAmount] = useState<number | null>(
    account ? (account.type === 'credit' ? -opening : opening) : null,
  )
  const [statementDay, setStatementDay] = useState(account?.statement_day?.toString() ?? '')
  const [creditLimit, setCreditLimit] = useState<number | null>(account?.credit_limit ?? null)
  const [nameError, setNameError] = useState<string>()

  const credit = type === 'credit'
  const pending = create.isPending || update.isPending
  const error = create.error ?? update.error ?? close.error ?? remove.error

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setNameError('Ponle un nombre a la cuenta')
      return
    }
    const value = amount ?? 0
    const input = {
      name: trimmed,
      type,
      institutionId: institutionId || null,
      openingBalance: credit ? -Math.abs(value) : value,
      statementDay: credit && statementDay ? Number(statementDay) : null,
      creditLimit: credit && creditLimit ? creditLimit : null,
    }
    const options = { onSuccess: onClose }
    if (account) update.mutate({ id: account.id, ...input }, options)
    else create.mutate(input, options)
  }

  return (
    <Dialog title={account ? 'Editar cuenta' : 'Nueva cuenta'} onClose={onClose}>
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
          placeholder="Cuenta RUT, Tarjeta Santander…"
          error={nameError}
          onChange={(event) => {
            setName(event.target.value)
            setNameError(undefined)
          }}
        />
        <SegmentedControl
          label="Tipo de cuenta"
          options={ACCOUNT_TYPE_OPTIONS}
          value={type}
          onChange={setType}
        />
        {type === 'tracking' && (
          <p className="-mt-2 m-0 text-sm text-muted">
            Una cuenta de seguimiento suma a tu patrimonio, pero no entra al presupuesto del mes.
          </p>
        )}
        <SelectField
          label="Banco (opcional)"
          value={institutionId}
          onChange={(event) => setInstitutionId(event.target.value)}
        >
          <option value="">Sin banco</option>
          {Object.entries(INSTITUTION_KIND_LABEL).map(([kind, label]) => (
            <optgroup key={kind} label={label}>
              {institutions.data
                ?.filter((institution) => institution.kind === kind)
                .map((institution) => (
                  <option key={institution.id} value={institution.id}>
                    {institution.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </SelectField>
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          {credit ? 'Deuda de hoy' : account ? 'Saldo inicial' : 'Saldo de hoy'}
          <MoneyInput
            value={amount}
            onChange={setAmount}
            currency="CLP"
            allowNegative={!credit}
            placeholder="0"
          />
        </label>
        {credit && (
          <label className="flex flex-col gap-1.5 text-sm font-bold">
            Cupo total (opcional)
            <MoneyInput
              value={creditLimit}
              onChange={setCreditLimit}
              currency="CLP"
              allowNegative={false}
              placeholder="0"
            />
            <span className="text-[13px] font-normal text-muted">
              Con el cupo ves cuánto te queda disponible en la tarjeta.
            </span>
          </label>
        )}
        {credit && (
          <SelectField
            label="Día de facturación"
            hint="Lo que compras hasta ese día entra en la facturación del mes. Con él la app propone en qué mes cae la primera cuota."
            value={statementDay}
            onChange={(event) => setStatementDay(event.target.value)}
          >
            <option value="">No lo sé todavía</option>
            {Array.from({ length: 31 }, (_, index) => index + 1).map((day) => (
              <option key={day} value={day}>
                Día {day}
              </option>
            ))}
          </SelectField>
        )}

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
        </div>
      </form>

      {account && (
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <Button
            variant="secondary"
            disabled={close.isPending}
            onClick={() =>
              close.mutate({ id: account.id, closed: !account.closed_at }, { onSuccess: onClose })
            }
          >
            {account.closed_at ? 'Reabrir cuenta' : 'Archivar cuenta'}
          </Button>
          {confirmDelete ? (
            <Button
              variant="ghost"
              className="text-over"
              disabled={remove.isPending}
              onClick={() => remove.mutate(account.id, { onSuccess: onClose })}
            >
              {remove.isPending ? 'Eliminando…' : 'Sí, eliminar'}
            </Button>
          ) : (
            <Button variant="ghost" className="text-over" onClick={() => setConfirmDelete(true)}>
              Eliminar
            </Button>
          )}
        </div>
      )}
    </Dialog>
  )
}
