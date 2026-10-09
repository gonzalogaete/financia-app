import { zodResolver } from '@hookform/resolvers/zod'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui/Button'
import { MoneyInput, type MoneyInputProps } from '@/components/ui/MoneyInput'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import type { SpaceKind } from '@/features/space/api'
import { cn } from '@/lib/cn'
import { rescaleMinor } from '@/lib/money-input'
import { useInstitutions } from '../api'
import {
  ACCOUNT_TYPES,
  CURRENCIES,
  JOINT_LABEL,
  type AccountFields,
  type OwnerOption,
} from '../model'
import {
  accountFormSchema,
  OTHER_INSTITUTION,
  toAccountFields,
  type AccountFormValues,
} from '../schema'
import { InstitutionPicker } from './InstitutionPicker'

export interface AccountFormProps {
  spaceKind: SpaceKind
  defaultValues: AccountFormValues
  ownerOptions: OwnerOption[]
  submitLabel: string
  pending: boolean
  apiError?: string
  onSubmit: (fields: AccountFields) => void
  onCancel: () => void
}

/** Alta y edición de una cuenta. Valida con zod y entrega los argumentos listos para la API. */
export function AccountForm(props: AccountFormProps) {
  const institutions = useInstitutions()
  const {
    control,
    register,
    getValues,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<AccountFormValues>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: props.defaultValues,
  })

  const [type, currency, institutionId] = useWatch({
    control,
    name: ['type', 'currency', 'institutionId'],
  })
  const shared = props.spaceKind === 'shared'
  const moneyPlaceholder = currency === 'CLP' ? '0' : '0,00'

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((values) => props.onSubmit(toAccountFields(values, props.spaceKind)))}
    >
      <FieldGroup label="Tipo">
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <SegmentedControl
              label="Tipo"
              value={field.value}
              onChange={field.onChange}
              options={ACCOUNT_TYPES}
            />
          )}
        />
      </FieldGroup>

      {/* En efectivo la institución no aplica: la API usa "Efectivo". */}
      {type !== 'cash' && (
        <>
          {institutions.isPending && (
            <p className="m-0 text-sm text-muted">Cargando instituciones…</p>
          )}
          {institutions.isError && (
            <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
              No pudimos cargar las instituciones. Puedes elegir “Otra” y escribir el nombre.
            </p>
          )}
          <Controller
            control={control}
            name="institutionId"
            render={({ field }) => (
              <InstitutionPicker
                institutions={institutions.data ?? []}
                value={field.value}
                onChange={field.onChange}
                error={errors.institutionId?.message}
              />
            )}
          />
          {institutionId === OTHER_INSTITUTION && (
            <TextField
              label="Nombre de la institución"
              error={errors.institutionName?.message}
              autoComplete="off"
              {...register('institutionName')}
            />
          )}
        </>
      )}

      <TextField
        label="Nombre"
        placeholder="Por ejemplo, CuentaRUT"
        error={errors.name?.message}
        autoComplete="off"
        {...register('name')}
      />

      <FieldGroup label="Moneda">
        <Controller
          control={control}
          name="currency"
          render={({ field }) => (
            <SegmentedControl
              label="Moneda"
              value={field.value}
              onChange={(next) => {
                // Mantiene los dígitos visibles: CLP 1.500 → USD 1.500,00 (y al revés).
                for (const name of ['initialBalance', 'creditLimit'] as const) {
                  const amount = getValues(name)
                  if (amount !== null) setValue(name, rescaleMinor(amount, field.value, next))
                }
                field.onChange(next)
              }}
              options={CURRENCIES}
            />
          )}
        />
      </FieldGroup>

      {shared && (
        <SelectField label="Titular" {...register('ownerId')}>
          {props.ownerOptions.map((owner) => (
            <option key={owner.id} value={owner.id}>
              {owner.label}
            </option>
          ))}
          <option value="">{JOINT_LABEL}</option>
        </SelectField>
      )}

      <Controller
        control={control}
        name="initialBalance"
        render={({ field }) => (
          <MoneyField
            label="Saldo inicial (opcional)"
            currency={currency}
            placeholder={moneyPlaceholder}
            error={errors.initialBalance?.message}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            ref={field.ref}
          />
        )}
      />

      {type === 'credit' && (
        <fieldset className="m-0 flex flex-col gap-4 border-0 p-0">
          <legend className="mb-1 p-0 text-sm font-extrabold">Tarjeta de crédito</legend>
          <Controller
            control={control}
            name="creditLimit"
            render={({ field }) => (
              <MoneyField
                label="Cupo (opcional)"
                currency={currency}
                allowNegative={false}
                placeholder={moneyPlaceholder}
                error={errors.creditLimit?.message}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
              />
            )}
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Día de facturación"
              inputMode="numeric"
              placeholder="1–31"
              error={errors.statementDay?.message}
              autoComplete="off"
              {...register('statementDay')}
            />
            <TextField
              label="Día de pago"
              inputMode="numeric"
              placeholder="1–31"
              error={errors.dueDay?.message}
              autoComplete="off"
              {...register('dueDay')}
            />
          </div>
        </fieldset>
      )}

      {props.apiError && (
        <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
          {props.apiError}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={props.pending}>
          {props.pending ? 'Guardando…' : props.submitLabel}
        </Button>
        <Button variant="ghost" onClick={props.onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}

function FieldGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span aria-hidden="true" className="text-sm font-bold">
        {label}
      </span>
      {children}
    </div>
  )
}

type TextFieldProps = ComponentProps<'input'> & { label: string; error?: string }

function TextField({ label, error, className, ...props }: TextFieldProps) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <input
        id={id}
        type="text"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(
          'min-h-11 rounded-tile border bg-surface px-3 text-base text-ink',
          'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
          error ? 'border-over' : 'border-line',
          className,
        )}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="m-0 text-sm font-semibold text-over">
          {error}
        </p>
      )}
    </div>
  )
}

type SelectFieldProps = ComponentProps<'select'> & { label: string }

function SelectField({ label, children, ...props }: SelectFieldProps) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <select
        id={id}
        className="min-h-11 rounded-tile border border-line bg-surface px-3 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
        {...props}
      >
        {children}
      </select>
    </div>
  )
}

function MoneyField({
  label,
  error,
  ...props
}: MoneyInputProps & { label: string; error?: string }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <MoneyInput
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="m-0 text-sm font-semibold text-over">
          {error}
        </p>
      )}
    </div>
  )
}
