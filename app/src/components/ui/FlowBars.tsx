import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'

export interface FlowMonth {
  /** Etiqueta corta del mes: "oct". */
  label: string
  income: number
  expense: number
  /** Resalta el mes (por ejemplo, el actual). */
  current?: boolean
}

/**
 * Ingresos contra gastos por mes: dos barras por mes, a la misma escala.
 */
export function FlowBars({ months, height = 120 }: { months: FlowMonth[]; height?: number }) {
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]))
  const summary = months
    .map(
      (m) =>
        `${m.label}: entraron ${formatMoney(m.income, 'CLP')}, salieron ${formatMoney(m.expense, 'CLP')}`,
    )
    .join('; ')
  const bar = (value: number) => `${Math.max((value / max) * 100, value > 0 ? 3 : 0).toFixed(1)}%`

  return (
    <div className="flex flex-col gap-2">
      <div role="img" aria-label={`Ingresos y gastos por mes. ${summary}`} className="flex gap-2">
        {months.map((m) => (
          <div key={m.label} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <div className="flex w-full items-end justify-center gap-1" style={{ height }}>
              <div
                className="w-[38%] max-w-4 rounded-t-md bg-income"
                style={{ height: bar(m.income) }}
              />
              <div
                className="w-[38%] max-w-4 rounded-t-md bg-expense"
                style={{ height: bar(m.expense) }}
              />
            </div>
            <span
              className={cn(
                'text-[11px] font-bold text-muted first-letter:uppercase',
                m.current && 'text-ink',
              )}
            >
              {m.label}
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-hidden="true">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px] bg-income" /> Ingresos
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px] bg-expense" /> Gastos
        </span>
      </div>
    </div>
  )
}
