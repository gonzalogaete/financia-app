import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { UfHint } from '@/components/ui/UfHint'
import { useUfValue } from '@/features/home/api'
import { errorMessage } from '@/lib/api-error'
import { monthLabel, type Month } from '@/lib/month'
import {
  useCreateEnvelope,
  useDeleteEnvelope,
  useSetMonthBudget,
  useUpdateEnvelope,
  type BudgetLine,
  type EnvelopeGroup,
  type PlanCurrency,
} from '../api'

/** Montos en UF: la API usa número con decimales; el campo, unidad mínima (4 decimales). */
const UF_SCALE = 10_000
const toMinor = (amount: number, currency: PlanCurrency) =>
  currency === 'UF' ? Math.round(amount * UF_SCALE) : amount
const fromMinor = (minor: number, currency: PlanCurrency) =>
  currency === 'UF' ? minor / UF_SCALE : minor

export interface EnvelopeDialogProps {
  spaceId: string
  shared: boolean
  month: Month
  groups: EnvelopeGroup[]
  /** Grupo preseleccionado al crear. */
  groupId?: string
  /** Sin línea, el diálogo crea un sobre nuevo. */
  line?: BudgetLine
  onClose: () => void
}

/**
 * Crear o editar un sobre. El monto mensual se guarda como versión desde el mes que se está
 * viendo (los anteriores no cambian); "solo este mes" lo deja como excepción del mes.
 */
export function EnvelopeDialog({
  spaceId,
  shared,
  month,
  groups,
  groupId,
  line,
  onClose,
}: EnvelopeDialogProps) {
  const create = useCreateEnvelope(spaceId)
  const update = useUpdateEnvelope(spaceId)
  const setMonth = useSetMonthBudget(spaceId)
  const remove = useDeleteEnvelope(spaceId)
  const ufValue = useUfValue(spaceId)

  const initialCurrency: PlanCurrency = line?.plan_currency ?? 'CLP'
  const initialAmount =
    line?.plan_amount != null ? toMinor(Number(line.plan_amount), initialCurrency) : null

  const [name, setName] = useState(line?.name ?? '')
  const [group, setGroup] = useState(line?.group_id ?? groupId ?? groups[0]?.id ?? '')
  const [mandatory, setMandatory] = useState(line?.is_mandatory ?? false)
  const [paysOnce, setPaysOnce] = useState(line?.pays_once ?? false)
  const [currency, setCurrency] = useState<PlanCurrency>(initialCurrency)
  const [amount, setAmount] = useState<number | null>(initialAmount)
  const [onlyThisMonth, setOnlyThisMonth] = useState(false)
  const [nameError, setNameError] = useState<string>()
  const [confirmDelete, setConfirmDelete] = useState(false)

  const pending = create.isPending || update.isPending || setMonth.isPending
  const error = create.error ?? update.error ?? setMonth.error ?? remove.error

  const submit = async () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setNameError('Ponle un nombre al sobre')
      return
    }
    const input = {
      name: trimmed,
      groupId: group,
      isMandatory: shared && mandatory,
      paysOnce,
      amount: amount === null ? null : fromMinor(amount, currency),
      currency,
    }
    try {
      if (!line) {
        await create.mutateAsync(input)
      } else if (onlyThisMonth) {
        await update.mutateAsync({ id: line.envelope_id, month, planChanged: false, ...input })
        // La excepción del mes va en pesos (CLP): una UF se convierte al valor del mes en el plan.
        await setMonth.mutateAsync({ id: line.envelope_id, month, amount: amount ?? 0 })
      } else {
        const planChanged = amount !== initialAmount || currency !== initialCurrency
        await update.mutateAsync({ id: line.envelope_id, month, planChanged, ...input })
      }
      onClose()
    } catch {
      // El error queda en la mutación y se muestra abajo.
    }
  }

  return (
    <Dialog title={line ? 'Editar sobre' : 'Nuevo sobre'} onClose={onClose}>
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
          maxLength={40}
          placeholder="Supermercado, Transporte…"
          error={nameError}
          onChange={(event) => {
            setName(event.target.value)
            setNameError(undefined)
          }}
        />
        <SelectField label="Grupo" value={group} onChange={(event) => setGroup(event.target.value)}>
          {groups.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">
            {onlyThisMonth ? `Asignado en ${monthLabel(month)}` : 'Monto mensual'}
          </span>
          {!onlyThisMonth && (
            <SegmentedControl
              label="Moneda"
              options={[
                { value: 'CLP', label: 'Pesos' },
                { value: 'UF', label: 'UF' },
              ]}
              value={currency}
              onChange={(next) => {
                setCurrency(next)
                setAmount(null)
              }}
            />
          )}
          <MoneyInput
            aria-label={onlyThisMonth ? 'Asignado este mes' : 'Monto mensual'}
            value={amount}
            onChange={setAmount}
            currency={!onlyThisMonth && currency === 'UF' ? 'CLF' : 'CLP'}
            allowNegative={false}
            placeholder="0"
          />
          {!onlyThisMonth && currency === 'UF' && <UfHint ufMinor={amount} ufValue={ufValue} />}
          {line && !onlyThisMonth && (
            <span className="text-[13px] text-muted">
              Rige desde {monthLabel(month)}; los meses anteriores no cambian.
            </span>
          )}
        </div>

        {line && (
          <label className="flex min-h-11 items-center gap-3 text-sm font-bold">
            <input
              type="checkbox"
              className="size-5 accent-(--color-accent)"
              checked={onlyThisMonth}
              onChange={(event) => {
                setOnlyThisMonth(event.target.checked)
                setAmount(event.target.checked ? line.budgeted : initialAmount)
              }}
            />
            Cambiar solo {monthLabel(month)}
          </label>
        )}
        {line?.is_override && !onlyThisMonth && (
          <Button
            variant="secondary"
            disabled={setMonth.isPending}
            onClick={() =>
              setMonth.mutate({ id: line.envelope_id, month, amount: null }, { onSuccess: onClose })
            }
          >
            Usar el monto mensual en {monthLabel(month)}
          </Button>
        )}

        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 size-5 shrink-0 accent-(--color-accent)"
            checked={paysOnce}
            onChange={(event) => setPaysOnce(event.target.checked)}
          />
          <span className="flex flex-col">
            <span className="font-bold">Se paga una vez al mes</span>
            <span className="text-[13px] text-muted">
              Suscripciones, arriendo, cuentas: el presupuesto te muestra "Pagar" para registrarlo
              en un toque.
            </span>
          </span>
        </label>

        {shared && (
          <label className="flex min-h-11 items-center gap-3 text-sm font-bold">
            <input
              type="checkbox"
              className="size-5 accent-(--color-accent)"
              checked={mandatory}
              onChange={(event) => setMandatory(event.target.checked)}
            />
            Gasto fijo del hogar
          </label>
        )}

        {error && (
          <p role="alert" className="m-0 rounded-tile bg-warn-soft p-3 text-sm text-warn-ink">
            {errorMessage(error)}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending || !group}>
            {pending ? 'Guardando…' : 'Guardar'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          {line &&
            (confirmDelete ? (
              <Button
                variant="ghost"
                className="ml-auto text-over"
                disabled={remove.isPending}
                onClick={() => remove.mutate(line.envelope_id, { onSuccess: onClose })}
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
