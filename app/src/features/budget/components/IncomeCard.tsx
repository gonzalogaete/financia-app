import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { z } from 'zod'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { useMe } from '@/features/household/api'
import { ConfirmDialog } from '@/features/household/components/ConfirmDialog'
import { firstName } from '@/features/household/labels'
import { useSpaceMembers, type Space } from '@/features/space/api'
import { errorMessage } from '@/lib/api-error'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import {
  useConfirmIncome,
  useDeleteIncome,
  useIncomes,
  usePayRules,
  useUnconfirmIncome,
  useUpsertIncome,
} from '../api'
import {
  fundedEarlyCount,
  fundedPeriodFor,
  incomeAmount,
  incomeDetail,
  isConfirmed,
  periodMonth,
  previousMonth,
  type Income,
  type Period,
} from '../model'
import { confirmIncomeSchema, incomeSchema, inputClass } from '../schema'
import { ApiAlert, Field } from './fields'

type IncomeValues = z.input<typeof incomeSchema>
type ConfirmValues = z.input<typeof confirmIncomeSchema>

// Valores por defecto de la DB mientras `my_spaces` no entregue el ciclo del espacio.
const DEFAULT_CYCLE_START = 1
const DEFAULT_LOOKAHEAD = 5

type Action =
  | { kind: 'add' }
  | { kind: 'edit'; income: Income }
  | { kind: 'confirm'; income: Income }
  | { kind: 'delete'; income: Income }

export interface IncomeCardProps {
  space: Space
  period: Period
  /** Total de ingresos del período (confirmados + esperados), de `budget_summary`. */
  total: number | undefined
}

/** "Ingresos que financian <mes>": sueldos en Personal, aportes en el Hogar (D-030). */
export function IncomeCard({ space, period, total }: IncomeCardProps) {
  const [action, setAction] = useState<Action | null>(null)
  const incomes = useIncomes(space.id, period.id)
  const rules = usePayRules(space.id)
  const unconfirm = useUnconfirmIncome(space.id, period.id)
  const shared = space.kind === 'shared'
  const month = periodMonth(period)
  const close = () => setAction(null)
  const list = incomes.data ?? []
  const early = fundedEarlyCount(list, period)

  return (
    <Card as="section" aria-labelledby="incomes-title">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="incomes-title" className="m-0 text-[15px] font-extrabold">
          {shared ? 'Aportes' : 'Ingresos'} que financian {month}
        </h2>
        {total !== undefined && (
          <span className="text-[15px] font-extrabold tabular-nums">
            {formatMoney(total, 'CLP')}
          </span>
        )}
      </div>

      {incomes.isPending && <PageLoading />}
      {incomes.isError && (
        <PageError message={errorMessage(incomes.error)} onRetry={() => void incomes.refetch()} />
      )}
      {incomes.isSuccess && list.length === 0 && (
        <p className="m-0 text-sm text-muted">
          {shared
            ? 'Aún no hay aportes en este período. Agrega lo que pone cada miembro.'
            : 'Aún no hay ingresos en este período. Configura tu día de pago en Ajustes o agrega tu sueldo.'}
        </p>
      )}

      {list.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {list.map((income) => {
            const rule = rules.data?.find((item) => item.user_id === income.user_id)
            const title = `${income.label} ${firstName(income.user_name)}`.trim()
            const confirmed = isConfirmed(income)
            return (
              <li key={income.id} className="flex flex-col gap-1.5">
                <div className="flex items-center gap-3">
                  <Avatar name={income.user_name || income.label} size={36} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-bold">{title}</span>
                    <span className="truncate text-xs text-muted">
                      {incomeDetail(income, rule)}
                    </span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-sm font-extrabold tabular-nums">
                      {formatMoney(incomeAmount(income), 'CLP')}
                    </span>
                    <span
                      className={cn(
                        'text-[11px] font-bold',
                        confirmed ? 'text-ok-ink' : 'text-muted',
                      )}
                    >
                      {confirmed ? 'Confirmado' : 'Esperado'}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-1">
                  {confirmed ? (
                    <Button
                      variant="ghost"
                      className="min-h-9 px-3 text-xs"
                      disabled={unconfirm.isPending}
                      aria-label={`Deshacer la confirmación de ${title}`}
                      onClick={() => unconfirm.mutate(income.id)}
                    >
                      Deshacer
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      className="min-h-9 px-3 text-xs"
                      aria-label={`Confirmar llegada de ${title}`}
                      onClick={() => setAction({ kind: 'confirm', income })}
                    >
                      Confirmar llegada
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    className="min-h-9 px-3 text-xs"
                    aria-label={`Editar ${title}`}
                    onClick={() => setAction({ kind: 'edit', income })}
                  >
                    Editar
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {unconfirm.isError && (
        <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
          {errorMessage(unconfirm.error)}
        </p>
      )}

      {early > 0 && (
        <p className="m-0 rounded-xl bg-bg px-3 py-2.5 text-xs leading-relaxed text-muted">
          {early > 1 ? 'Llegaron' : 'Llegó'} en los últimos días de {previousMonth(period)}, así que{' '}
          {early > 1 ? 'financian' : 'financia'} {month}.
        </p>
      )}

      <Button variant="ghost" className="self-start" onClick={() => setAction({ kind: 'add' })}>
        <Icon name="plus" size={18} strokeWidth={2.4} />
        Agregar {shared ? 'aporte' : 'ingreso'}
      </Button>

      {(action?.kind === 'add' || action?.kind === 'edit') && (
        <IncomeDialog
          space={space}
          period={period}
          income={action.kind === 'edit' ? action.income : undefined}
          onDelete={
            action.kind === 'edit'
              ? () => setAction({ kind: 'delete', income: action.income })
              : undefined
          }
          onClose={close}
        />
      )}
      {action?.kind === 'confirm' && (
        <ConfirmIncomeDialog space={space} period={period} income={action.income} onClose={close} />
      )}
      {action?.kind === 'delete' && (
        <DeleteIncomeDialog space={space} period={period} income={action.income} onClose={close} />
      )}
    </Card>
  )
}

interface DialogProps {
  space: Space
  period: Period
  onClose: () => void
}

function IncomeDialog({
  space,
  period,
  income,
  onDelete,
  onClose,
}: DialogProps & { income?: Income; onDelete?: () => void }) {
  const shared = space.kind === 'shared'
  const me = useMe()
  const members = useSpaceMembers(space.id, shared && !income)
  const upsert = useUpsertIncome(space.id, period.id)
  const labelId = useId()
  const amountId = useId()
  const memberId = useId()
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<IncomeValues>({
    resolver: zodResolver(incomeSchema),
    defaultValues: {
      userId: income?.user_id ?? me.data?.id ?? '',
      label: income?.label ?? (shared ? 'Aporte' : 'Sueldo'),
      expectedAmount: income?.expected_amount ?? null,
    },
  })

  const onSubmit = handleSubmit((values) =>
    upsert.mutate(
      {
        id: income?.id,
        userId: shared && !income && values.userId ? values.userId : undefined,
        label: values.label.trim(),
        expectedAmount: values.expectedAmount ?? 0,
      },
      { onSuccess: onClose },
    ),
  )

  return (
    <Dialog
      title={income ? 'Editar ingreso' : shared ? 'Nuevo aporte' : 'Nuevo ingreso'}
      onClose={onClose}
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {shared && !income && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={memberId} className="text-sm font-bold">
              De
            </label>
            <select
              id={memberId}
              className="min-h-11 rounded-tile border border-line bg-surface px-3 text-base text-ink"
              {...register('userId')}
            >
              {(members.data ?? []).map((member) => (
                <option key={member.user_id} value={member.user_id}>
                  {member.display_name || 'Sin nombre'}
                </option>
              ))}
            </select>
          </div>
        )}
        <Field id={labelId} label="Etiqueta" error={errors.label?.message}>
          <input
            id={labelId}
            type="text"
            autoComplete="off"
            aria-invalid={errors.label ? true : undefined}
            className={inputClass(!!errors.label)}
            {...register('label')}
          />
        </Field>
        <Field id={amountId} label="Monto esperado" error={errors.expectedAmount?.message}>
          <Controller
            control={control}
            name="expectedAmount"
            render={({ field }) => (
              <MoneyInput
                id={amountId}
                currency="CLP"
                allowNegative={false}
                placeholder="0"
                aria-invalid={errors.expectedAmount ? true : undefined}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
              />
            )}
          />
        </Field>
        {upsert.isError && <ApiAlert error={upsert.error} />}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={upsert.isPending}>
            {upsert.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          {onDelete && (
            <Button variant="ghost" className="ml-auto" onClick={onDelete}>
              Eliminar
            </Button>
          )}
        </div>
      </form>
    </Dialog>
  )
}

function ConfirmIncomeDialog({ space, period, income, onClose }: DialogProps & { income: Income }) {
  const confirm = useConfirmIncome(space.id, period.id)
  const amountId = useId()
  const dateId = useId()
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ConfirmValues>({
    resolver: zodResolver(confirmIncomeSchema),
    defaultValues: {
      amount: income.expected_amount > 0 ? income.expected_amount : null,
      on: income.expected_on ?? '',
      move: false,
    },
  })
  // Si la fecha recibida financia otro período, se ofrece moverlo allá (opcional).
  const on = useWatch({ control, name: 'on' })
  const target = /^\d{4}-\d{2}-\d{2}$/.test(on)
    ? fundedPeriodFor(
        on,
        space.cycle_start_day ?? DEFAULT_CYCLE_START,
        space.income_lookahead_days ?? DEFAULT_LOOKAHEAD,
      )
    : undefined
  const offerMove = target !== undefined && target.starts_on !== period.starts_on

  const onSubmit = handleSubmit((values) =>
    confirm.mutate(
      { id: income.id, amount: values.amount ?? 0, on: values.on, move: offerMove && values.move },
      { onSuccess: onClose },
    ),
  )

  return (
    <Dialog title={`Confirmar llegada: ${income.label}`} onClose={onClose}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field id={amountId} label="Monto recibido" error={errors.amount?.message}>
          <Controller
            control={control}
            name="amount"
            render={({ field }) => (
              <MoneyInput
                id={amountId}
                currency="CLP"
                allowNegative={false}
                placeholder="0"
                aria-invalid={errors.amount ? true : undefined}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
              />
            )}
          />
        </Field>
        <Field id={dateId} label="Fecha en que llegó" error={errors.on?.message}>
          <input
            id={dateId}
            type="date"
            aria-invalid={errors.on ? true : undefined}
            className={inputClass(!!errors.on)}
            {...register('on')}
          />
        </Field>
        {offerMove ? (
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-accent" {...register('move')} />
            <span>
              Mover este ingreso a {periodMonth(target)}
              <span className="block text-xs text-muted">
                Con esa fecha financia {periodMonth(target)}. Si no lo mueves, sigue en{' '}
                {periodMonth(period)}.
              </span>
            </span>
          </label>
        ) : (
          <p className="m-0 text-xs text-muted">
            Aunque llegue otro día, sigue financiando este período.
          </p>
        )}
        {confirm.isError && <ApiAlert error={confirm.error} />}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={confirm.isPending}>
            {confirm.isPending ? 'Confirmando…' : 'Confirmar'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

function DeleteIncomeDialog({ space, period, income, onClose }: DialogProps & { income: Income }) {
  const remove = useDeleteIncome(space.id, period.id)
  return (
    <ConfirmDialog
      title={`¿Eliminar ${income.label}?`}
      confirmLabel="Eliminar"
      pendingLabel="Eliminando…"
      pending={remove.isPending}
      error={remove.isError ? errorMessage(remove.error) : undefined}
      onConfirm={() => remove.mutate(income.id, { onSuccess: onClose })}
      onClose={onClose}
    >
      <p className="m-0">Dejará de contar en los ingresos de este período.</p>
    </ConfirmDialog>
  )
}
