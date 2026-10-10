import { zodResolver } from '@hookform/resolvers/zod'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui/Button'
import { CategoryIcon } from '@/components/ui/CategoryIcon'
import { Icon } from '@/components/ui/Icon'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { cn } from '@/lib/cn'
import {
  ENVELOPE_ICONS,
  envelopeIcon,
  envelopeTone,
  GROUPS,
  PACES,
  TONES,
  type EnvelopeFields,
  type GroupKind,
} from '../model'
import { envelopeFormSchema, toEnvelopeFields, type EnvelopeFormValues } from '../schema'

export interface EnvelopeFormProps {
  defaultValues: EnvelopeFormValues
  submitLabel: string
  pending: boolean
  apiError?: string
  onSubmit: (fields: EnvelopeFields) => void
  onCancel: () => void
  /** Solo al editar: abre la confirmación para archivar. */
  onArchive?: () => void
}

const GROUP_OPTIONS = GROUPS.map((group) => ({ value: group.kind, label: group.short }))

/** Alta y edición de un sobre. El ritmo solo aparece en Día a día. */
export function EnvelopeForm(props: EnvelopeFormProps) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EnvelopeFormValues>({
    resolver: zodResolver(envelopeFormSchema),
    defaultValues: props.defaultValues,
  })
  const [group, color, pace] = useWatch({ control, name: ['group', 'color', 'pace'] })
  const tone = envelopeTone(color)
  // Si el sobre trae un ícono que la grilla no ofrece (válido en la API), se agrega para no perderlo.
  const current = envelopeIcon(props.defaultValues.icon)
  const icons = ENVELOPE_ICONS.includes(current) ? ENVELOPE_ICONS : [...ENVELOPE_ICONS, current]

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((values) => props.onSubmit(toEnvelopeFields(values)))}
    >
      <div className="flex flex-col gap-1.5">
        <span aria-hidden="true" className="text-sm font-bold">
          Grupo
        </span>
        <Controller
          control={control}
          name="group"
          render={({ field }) => (
            <SegmentedControl<GroupKind>
              label="Grupo"
              value={field.value}
              onChange={field.onChange}
              options={GROUP_OPTIONS}
            />
          )}
        />
      </div>

      <TextField
        label="Nombre"
        placeholder="Por ejemplo, Supermercado"
        error={errors.name?.message}
        autoComplete="off"
        {...register('name')}
      />

      <Fieldset legend="Ícono">
        <div className="grid grid-cols-5 gap-2">
          {icons.map((icon) => (
            <label key={icon} className="relative flex cursor-pointer justify-center">
              <input
                type="radio"
                value={icon}
                aria-label={ICON_LABELS[icon] ?? icon}
                className="peer absolute size-full cursor-pointer opacity-0"
                {...register('icon')}
              />
              <CategoryIcon
                icon={icon}
                tone={tone}
                size="lg"
                className="outline-offset-2 peer-checked:outline-2 peer-checked:outline-accent peer-focus-visible:outline-2 peer-focus-visible:outline-accent-strong"
              />
            </label>
          ))}
        </div>
      </Fieldset>

      <Fieldset legend="Color">
        <div className="flex flex-wrap gap-2">
          {TONES.map((item) => (
            <label key={item.tone} className="relative flex cursor-pointer">
              <input
                type="radio"
                value={item.tone}
                aria-label={item.label}
                className="peer absolute size-full cursor-pointer opacity-0"
                {...register('color')}
              />
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-11 items-center justify-center rounded-full outline-offset-2 peer-checked:outline-2 peer-checked:outline-accent peer-focus-visible:outline-2 peer-focus-visible:outline-accent-strong',
                  SWATCHES[item.tone],
                )}
              >
                {item.tone === tone && <Icon name="check" size={18} strokeWidth={2.4} />}
              </span>
            </label>
          ))}
        </div>
      </Fieldset>

      {group === 'variable' ? (
        <Fieldset legend="Ritmo">
          <div className="flex flex-col gap-2">
            {PACES.map((option) => (
              <label
                key={option.kind}
                className="flex cursor-pointer items-start gap-3 rounded-tile border border-line p-3 has-checked:border-accent has-checked:bg-accent-soft"
              >
                <input
                  type="radio"
                  value={option.kind}
                  className="mt-1 size-4 accent-accent"
                  {...register('pace')}
                />
                <span className="flex flex-col">
                  <span className="font-extrabold">{option.label}</span>
                  <span className="text-sm text-muted">{option.hint}</span>
                </span>
              </label>
            ))}
          </div>
          {pace === 'front_loaded' && (
            <div className="grid grid-cols-2 gap-3">
              <TextField
                label="% al inicio"
                inputMode="numeric"
                placeholder="40"
                error={errors.sharePct?.message}
                autoComplete="off"
                {...register('sharePct')}
              />
              <TextField
                label="En los primeros días"
                inputMode="numeric"
                placeholder="3"
                error={errors.days?.message}
                autoComplete="off"
                {...register('days')}
              />
            </div>
          )}
        </Fieldset>
      ) : (
        <p className="m-0 text-sm text-muted">
          {group === 'fixed'
            ? 'Los obligatorios se pagan cuando llega la cuenta: no tienen ritmo.'
            : 'El ahorro se aparta una vez en el mes: no tiene ritmo.'}
        </p>
      )}

      {props.apiError && (
        <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
          {props.apiError}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={props.pending}>
          {props.pending ? 'Guardando…' : props.submitLabel}
        </Button>
        <Button variant="ghost" onClick={props.onCancel}>
          Cancelar
        </Button>
        {props.onArchive && (
          <Button variant="ghost" className="ml-auto" onClick={props.onArchive}>
            Archivar sobre
          </Button>
        )}
      </div>
    </form>
  )
}

const ICON_LABELS: Partial<Record<string, string>> = {
  cart: 'Carro de compras',
  home: 'Casa',
  bolt: 'Rayo',
  utensils: 'Cubiertos',
  car: 'Auto',
  heart: 'Corazón',
  star: 'Estrella',
  play: 'Play',
  lock: 'Candado',
  target: 'Meta',
  wallet: 'Billetera',
  bank: 'Banco',
  trend: 'Tendencia',
  bell: 'Campana',
  mail: 'Sobre de correo',
}

// Clases literales para que Tailwind las detecte al compilar.
const SWATCHES: Record<string, string> = {
  orange: 'bg-env-orange text-env-orange-ink',
  pink: 'bg-env-pink text-env-pink-ink',
  yellow: 'bg-env-yellow text-env-yellow-ink',
  blue: 'bg-env-blue text-env-blue-ink',
  green: 'bg-env-green text-env-green-ink',
  violet: 'bg-env-violet text-env-violet-ink',
  gray: 'bg-env-gray text-env-gray-ink',
}

function Fieldset({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-1.5 p-0 text-sm font-bold">{legend}</legend>
      {children}
    </fieldset>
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
