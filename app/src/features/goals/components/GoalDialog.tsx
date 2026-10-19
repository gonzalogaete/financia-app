import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { UfHint } from '@/components/ui/UfHint'
import {
  useAccounts,
  useCreateAccount,
  useInstitutions,
  type AccountType,
} from '@/features/accounts/api'
import { INSTITUTION_KIND_LABEL } from '@/features/accounts/labels'
import { useUfValue } from '@/features/home/api'
import { errorMessage } from '@/lib/api-error'
import { formatMoney } from '@/lib/money'
import { todayCl } from '@/lib/month'
import {
  useCreateGoal,
  useDeleteGoal,
  useGoalAllocations,
  useUpdateGoal,
  type Goal,
  type GoalCurrency,
} from '../api'

/** Montos en UF: la API usa número con decimales; el campo, unidad mínima (4 decimales). */
const UF_SCALE = 10_000
/** Opción del selector de cuenta que abre el mini formulario de cuenta nueva. */
const NEW_ACCOUNT = 'nueva'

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
  const allocations = useGoalAllocations(spaceId)
  const institutions = useInstitutions()
  const ufValue = useUfValue(spaceId)
  const createAccount = useCreateAccount(spaceId)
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
  // Cuenta nueva creada desde aquí (sin salir de la meta).
  const [newAccountName, setNewAccountName] = useState('')
  const [newAccountType, setNewAccountType] = useState<AccountType>('tracking')
  const [newInstitution, setNewInstitution] = useState('')
  const [newBalance, setNewBalance] = useState<number | null>(null)
  const [nameError, setNameError] = useState<string>()
  const [accountError, setAccountError] = useState<string>()
  const [confirmDelete, setConfirmDelete] = useState(false)

  const creatingAccount = accountId === NEW_ACCOUNT
  const pending = create.isPending || update.isPending || createAccount.isPending
  const error = createAccount.error ?? create.error ?? update.error ?? remove.error
  const linkable = (accounts.data ?? []).filter((a) => !a.is_unassigned && !a.closed_at)

  const submit = async () => {
    const trimmed = name.trim()
    if (!trimmed) return setNameError('Ponle un nombre a la meta')
    let linked = accountId || null
    if (creatingAccount) {
      if (!newAccountName.trim()) return setAccountError('Ponle un nombre a la cuenta')
      try {
        const account = await createAccount.mutateAsync({
          name: newAccountName.trim(),
          type: newAccountType,
          institutionId: newInstitution || null,
          openingBalance: newBalance ?? 0,
        })
        linked = account.id
        setAccountId(account.id)
      } catch {
        return // el error de la cuenta se muestra abajo
      }
    }
    const input = {
      name: trimmed,
      currency,
      targetAmount:
        target === null || target === 0 ? null : currency === 'UF' ? target / UF_SCALE : target,
      targetDate: targetDate || null,
      monthlyAmount: monthly || null,
      accountId: linked,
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
          void submit()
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
          {currency === 'UF' && <UfHint ufMinor={target} ufValue={ufValue} />}
        </div>

        <TextField
          label="Para cuándo (opcional)"
          type="date"
          value={targetDate}
          min={todayCl()}
          onChange={(event) => setTargetDate(event.target.value)}
        />

        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Cuánto destinas al mes, en pesos (opcional)
          <MoneyInput
            value={monthly}
            onChange={setMonthly}
            currency="CLP"
            allowNegative={false}
            placeholder="$0"
          />
          {currency === 'UF' && monthly && ufValue ? (
            <span className="text-[13px] font-normal text-muted">
              ≈ {formatMoney(Math.round((monthly / ufValue) * 10_000), 'CLF')} al mes
            </span>
          ) : null}
        </label>

        <SelectField
          label="Cuenta donde está el ahorro (opcional)"
          value={accountId}
          onChange={(event) => {
            setAccountId(event.target.value)
            setAccountError(undefined)
          }}
        >
          <option value="">Ninguna: lo voy apartando</option>
          {linkable.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
          <option value={NEW_ACCOUNT}>+ Crear una cuenta de ahorro</option>
        </SelectField>

        {(() => {
          // Finan-037: la cuenta ya financia otras metas → el saldo se reparte, no se duplica.
          const others = (allocations.data ?? []).filter(
            (x) => x.account_id === accountId && x.goal_id !== goal?.id,
          )
          if (others.length === 0 || accountId === goal?.account_id) return null
          return (
            <p className="m-0 rounded-tile bg-accent-soft p-3 text-[13px] text-accent-strong">
              Esta cuenta ya financia {others.map((x) => `«${x.goal_name}»`).join(', ')}. La meta
              parte en $0: después reparte el saldo de la cuenta desde la meta o desde Cuentas.
            </p>
          )
        })()}

        {creatingAccount ? (
          <fieldset className="m-0 flex flex-col gap-3 rounded-tile border border-line p-3">
            <legend className="px-1 text-sm font-extrabold">Cuenta nueva</legend>
            <TextField
              label="Nombre de la cuenta"
              value={newAccountName}
              maxLength={60}
              placeholder="Fintual, Cuenta de ahorro…"
              error={accountError}
              onChange={(event) => {
                setNewAccountName(event.target.value)
                setAccountError(undefined)
              }}
            />
            <SegmentedControl
              label="Tipo de cuenta"
              options={[
                { value: 'tracking', label: 'Inversión o ahorro' },
                { value: 'debit', label: 'Cuenta bancaria' },
              ]}
              value={newAccountType}
              onChange={setNewAccountType}
            />
            <SelectField
              label="Banco o institución (opcional)"
              value={newInstitution}
              onChange={(event) => setNewInstitution(event.target.value)}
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
              Cuánto tiene hoy, en pesos
              <MoneyInput
                value={newBalance}
                onChange={setNewBalance}
                currency="CLP"
                allowNegative={false}
                placeholder="$0"
              />
            </label>
          </fieldset>
        ) : (
          <p className="-mt-2 m-0 text-[13px] text-muted">
            Con una cuenta (por ejemplo Fintual), su saldo cuenta como ahorrado. Sin cuenta, apartas
            montos que siguen en tus cuentas.
          </p>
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
