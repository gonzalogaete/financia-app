import { MoneyInput } from '@/components/ui/MoneyInput'
import { SelectField } from '@/components/ui/SelectField'
import { MAX_INSTALLMENTS, MIN_INSTALLMENTS } from '@/lib/installments'
import { formatMoney } from '@/lib/money'
import { addMonths, monthLabel } from '@/lib/month'
import { resolvePlan, type InstallmentPlan } from '../installment-plan'

/** "¿En cuotas?" con el número de cuotas, el valor de la cuota y el mes de la primera. */
export function InstallmentFields({
  plan,
  onChange,
  amount,
  date,
  statementDay,
}: {
  plan: InstallmentPlan
  onChange: (plan: InstallmentPlan) => void
  amount: number | null
  date: string
  statementDay: number | null
}) {
  const resolved = resolvePlan(plan, amount, date, statementDay)
  const bought = date.slice(0, 7)

  return (
    <div className="flex flex-col gap-3 rounded-tile bg-accent-soft/50 p-3">
      <label className="flex min-h-11 items-center gap-3 text-sm font-bold">
        <input
          type="checkbox"
          className="size-5 accent-(--color-accent)"
          checked={plan.on}
          onChange={(event) => onChange({ ...plan, on: event.target.checked })}
        />
        ¿En cuotas?
      </label>

      {plan.on && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Cuotas"
              value={plan.count}
              onChange={(event) =>
                // Al cambiar el número, la cuota se vuelve a proponer desde el monto.
                onChange({ ...plan, count: Number(event.target.value), cuota: undefined })
              }
            >
              {Array.from(
                { length: MAX_INSTALLMENTS - MIN_INSTALLMENTS + 1 },
                (_, index) => index + MIN_INSTALLMENTS,
              ).map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </SelectField>
            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-bold">
              Valor de la cuota
              <MoneyInput
                value={plan.cuota !== undefined ? plan.cuota : amount ? resolved.cuota : null}
                onChange={(value) => onChange({ ...plan, cuota: value })}
                currency="CLP"
                allowNegative={false}
                placeholder="0"
              />
            </label>
          </div>
          <SelectField
            label="Primera cuota"
            hint={
              statementDay == null
                ? 'Agrega el día de facturación de la tarjeta en Cuentas y la app lo propone sola.'
                : `Propuesta según el día de facturación (día ${statementDay}).`
            }
            value={resolved.from}
            onChange={(event) => onChange({ ...plan, from: event.target.value })}
          >
            {Array.from({ length: 13 }, (_, index) => addMonths(bought, index)).map((month) => (
              <option key={month} value={month}>
                {monthLabel(month)}
              </option>
            ))}
          </SelectField>
          {resolved.total > 0 && (
            <p className="m-0 text-[13px] text-muted">
              Deuda total <strong className="text-ink">{formatMoney(resolved.total, 'CLP')}</strong>
              {resolved.interest > 0 &&
                ` (incluye ${formatMoney(resolved.interest, 'CLP')} de interés)`}
              . Cada mes, desde {monthLabel(resolved.from)}, el sobre cuenta solo la cuota.
            </p>
          )}
        </>
      )}
    </div>
  )
}
