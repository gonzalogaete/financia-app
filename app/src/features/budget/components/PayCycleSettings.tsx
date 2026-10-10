import { zodResolver } from '@hookform/resolvers/zod'
import { useId } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { PageError, PageLoading } from '@/components/layout/PageStatus'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { useMe } from '@/features/household/api'
import type { Space } from '@/features/space/api'
import { errorMessage } from '@/lib/api-error'
import { usePayRules, useSetPayRule, useUpdateCycle } from '../api'
import { PAY_RULES, shortDate, type PayRule } from '../model'
import {
  cycleSchema,
  inputClass,
  payRuleSchema,
  toPayRuleInput,
  type PayRuleValues,
} from '../schema'
import { ApiAlert, Field } from './fields'

const DEFAULT_CYCLE_START = 1
const DEFAULT_LOOKAHEAD = 5

type CycleValues = { startDay: string; lookahead: string }

/** Ajustes → "Días de pago y ciclo" del espacio activo. */
export function PayCycleSettings({ space }: { space: Space }) {
  const me = useMe()
  const rules = usePayRules(space.id)
  const shared = space.kind === 'shared'
  const mine = rules.data?.find((rule) => rule.user_id === me.data?.id)

  return (
    <Card as="section" aria-labelledby="pay-cycle-title">
      <div className="flex flex-col gap-0.5">
        <h2 id="pay-cycle-title" className="m-0 text-base font-extrabold">
          Días de pago y ciclo
        </h2>
        <p className="m-0 text-sm text-muted">En {shared ? space.name : 'tu espacio Personal'}.</p>
      </div>
      {(rules.isPending || me.isPending) && <PageLoading />}
      {rules.isError && (
        <PageError message={errorMessage(rules.error)} onRetry={() => void rules.refetch()} />
      )}
      {rules.isSuccess && me.isSuccess && <PayRuleForm key={space.id} space={space} rule={mine} />}
      {space.role === 'owner' && <CycleForm key={`cycle-${space.id}`} space={space} />}
    </Card>
  )
}

function PayRuleForm({ space, rule }: { space: Space; rule: PayRule | undefined }) {
  const save = useSetPayRule(space.id)
  const ids = { rule: useId(), day: useId(), label: useId(), amount: useId() }
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PayRuleValues>({
    resolver: zodResolver(payRuleSchema),
    defaultValues: {
      rule: PAY_RULES.find((item) => item.value === rule?.rule)?.value ?? 'fixed_day',
      day: rule?.day?.toString() ?? '',
      label: rule?.label ?? (space.kind === 'shared' ? 'Aporte' : 'Sueldo'),
      expectedAmount: rule ? rule.expected_amount : null,
    },
  })
  const kind = useWatch({ control, name: 'rule' })
  const next = save.data?.next_expected_on ?? rule?.next_expected_on

  return (
    <form
      noValidate
      aria-label="Mi regla de pago"
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((values) => save.mutate(toPayRuleInput(values)))}
    >
      <h3 className="m-0 text-sm font-extrabold text-muted">Mi día de pago</h3>
      <Field id={ids.rule} label="Cuándo me pagan">
        <select id={ids.rule} className={inputClass(false)} {...register('rule')}>
          {PAY_RULES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </Field>
      {kind !== 'last_business_day' && (
        <Field
          id={ids.day}
          label={kind === 'variable' ? 'Día aproximado (opcional)' : 'Día del mes'}
          error={errors.day?.message}
        >
          <input
            id={ids.day}
            type="text"
            inputMode="numeric"
            placeholder="1–31"
            autoComplete="off"
            aria-invalid={errors.day ? true : undefined}
            className={inputClass(!!errors.day)}
            {...register('day')}
          />
        </Field>
      )}
      {kind === 'last_business_day' && (
        <p className="m-0 text-xs text-muted">
          Sin contar sábados, domingos ni feriados: si el último día cae en uno, se adelanta.
        </p>
      )}
      <Field id={ids.label} label="Etiqueta" error={errors.label?.message}>
        <input
          id={ids.label}
          type="text"
          autoComplete="off"
          aria-invalid={errors.label ? true : undefined}
          className={inputClass(!!errors.label)}
          {...register('label')}
        />
      </Field>
      <Field id={ids.amount} label="Monto esperado">
        <Controller
          control={control}
          name="expectedAmount"
          render={({ field }) => (
            <MoneyInput
              id={ids.amount}
              currency="CLP"
              allowNegative={false}
              placeholder="0"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
            />
          )}
        />
      </Field>
      {next && (
        <p className="m-0 text-sm">
          Próximo pago esperado: <strong>{shortDate(next)}</strong>
        </p>
      )}
      {save.isError && <ApiAlert error={save.error} />}
      {save.isSuccess && (
        <p role="status" className="m-0 text-sm font-semibold text-ok-ink">
          Guardado.
        </p>
      )}
      <Button type="submit" className="self-start" disabled={save.isPending}>
        {save.isPending ? 'Guardando…' : 'Guardar día de pago'}
      </Button>
    </form>
  )
}

function CycleForm({ space }: { space: Space }) {
  const update = useUpdateCycle(space.id)
  const ids = { start: useId(), lookahead: useId() }
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CycleValues>({
    resolver: zodResolver(cycleSchema),
    defaultValues: {
      startDay: String(space.cycle_start_day ?? DEFAULT_CYCLE_START),
      lookahead: String(space.income_lookahead_days ?? DEFAULT_LOOKAHEAD),
    },
  })

  return (
    <form
      noValidate
      aria-label="Ciclo del presupuesto"
      className="flex flex-col gap-4 border-t border-line pt-4"
      onSubmit={handleSubmit((values) =>
        update.mutate({ startDay: Number(values.startDay), lookahead: Number(values.lookahead) }),
      )}
    >
      <h3 className="m-0 text-sm font-extrabold text-muted">Ciclo del presupuesto</h3>
      <div className="grid grid-cols-2 gap-3">
        <Field id={ids.start} label="Día de inicio" error={errors.startDay?.message}>
          <input
            id={ids.start}
            type="text"
            inputMode="numeric"
            placeholder="1–28"
            autoComplete="off"
            aria-invalid={errors.startDay ? true : undefined}
            className={inputClass(!!errors.startDay)}
            {...register('startDay')}
          />
        </Field>
        <Field id={ids.lookahead} label="Días de anticipación" error={errors.lookahead?.message}>
          <input
            id={ids.lookahead}
            type="text"
            inputMode="numeric"
            placeholder="0–15"
            autoComplete="off"
            aria-invalid={errors.lookahead ? true : undefined}
            className={inputClass(!!errors.lookahead)}
            {...register('lookahead')}
          />
        </Field>
      </div>
      <p className="m-0 text-xs text-muted">
        Cada período empieza ese día del mes. Un pago que llega en los días de anticipación antes
        del inicio financia el período que viene. Los cambios aplican a los períodos futuros.
      </p>
      {update.isError && <ApiAlert error={update.error} />}
      {update.isSuccess && (
        <p role="status" className="m-0 text-sm font-semibold text-ok-ink">
          Guardado.
        </p>
      )}
      <Button type="submit" variant="secondary" className="self-start" disabled={update.isPending}>
        {update.isPending ? 'Guardando…' : 'Guardar ciclo'}
      </Button>
    </form>
  )
}
